import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Inbox,
  Link2,
  Loader2,
  Lock,
  MapPin,
  Package,
  Pencil,
  Plus,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import { messageApi, productApi, uploadApi } from '../services/api';
import { normalizeProduct } from '../utils/normalize';
import { Product } from '../types';

interface AdminPanelProps {
  isAdmin: boolean;
  userProfile: { _id?: string; name: string; email: string; role?: string; avatar?: string } | null;
  onGoSignIn: () => void;
  onProductsChanged: () => void;
}

interface ProductForm {
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: string;
  description: string;
  location: string;
  keywords: string;
  sellerName: string;
  sellerPhone: string;
  status: 'available' | 'sold';
  images: string[];
}

const EMPTY_FORM: ProductForm = {
  name: '',
  brand: '',
  category: 'smartphones',
  condition: 'new',
  price: '',
  description: '',
  location: '',
  keywords: '',
  sellerName: '',
  sellerPhone: '',
  status: 'available',
  images: []
};

const CATEGORIES = ['smartphones', 'tablets', 'laptops', 'audio', 'watches', 'accessories', 'other'];
const CONDITIONS = ['new', 'used-like-new', 'used-good', 'used-fair'];

const inputClass =
  'w-full px-4 py-2.5 rounded-xl bg-[#101415] border border-[#464554]/40 text-sm text-white placeholder-[#c7c4d7]/50 focus:border-[#c0c1ff] outline-none transition-colors';
const labelClass = 'block text-xs font-semibold uppercase tracking-wider text-[#c7c4d7] mb-1.5';

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const formatTime = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};

export default function AdminPanel({ isAdmin, userProfile, onGoSignIn, onProductsChanged }: AdminPanelProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [listQuery, setListQuery] = useState('');
  const [view, setView] = useState<'list' | 'form' | 'inbox'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadProducts = useCallback(() => {
    setLoading(true);
    productApi
      .getProducts({ limit: 200 })
      .then(res => {
        if (res.success && Array.isArray(res.data)) setProducts(res.data.map(normalizeProduct));
      })
      .catch(() => setError('Failed to load products. Is the backend running?'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isAdmin) loadProducts();
  }, [isAdmin, loadProducts]);

  const [messages, setMessages] = useState<any[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const loadMessages = useCallback(() => {
    setMessagesLoading(true);
    messageApi
      .getAll()
      .then(res => {
        if (res.success && Array.isArray(res.data)) setMessages(res.data);
      })
      .catch(() => {})
      .finally(() => setMessagesLoading(false));
  }, []);

  useEffect(() => {
    if (isAdmin) loadMessages();
  }, [isAdmin, loadMessages]);

  const unreadCount = messages.filter(m => !m.read).length;

  const markRead = async (id: string) => {
    try {
      await messageApi.markRead(id);
      setMessages(prev => prev.map(m => (m._id === id ? { ...m, read: true } : m)));
    } catch { /* ignore */ }
  };

  const deleteMessage = async (id: string) => {
    try {
      await messageApi.remove(id);
      setMessages(prev => prev.filter(m => m._id !== id));
      showToast('Message deleted', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete message', 'error');
    }
  };

  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);

  const sendReply = async (msg: any) => {
    const text = replyText.trim();
    if (!text) return;
    setReplySending(true);
    try {
      await messageApi.reply(msg._id, text);
      setReplyFor(null);
      setReplyText('');
      loadMessages();
      showToast(`Reply sent to ${msg.from?.name || 'customer'}`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to send reply', 'error');
    } finally {
      setReplySending(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto py-16 animate-in fade-in duration-300">
        <div className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-10 text-center space-y-5 shadow-2xl">
          <div className="inline-flex p-4 rounded-2xl bg-red-500/10 text-red-400">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold font-display text-white">Admin Access Required</h2>
          <p className="text-sm text-[#c7c4d7]">
            This dashboard is protected. Please sign in with an admin account to manage products.
          </p>
          <button
            onClick={onGoSignIn}
            className="bg-[#c0c1ff] text-[#1000a9] px-8 py-3 rounded-2xl font-bold text-sm hover:bg-[#8083ff] hover:text-white transition-all shadow-lg"
          >
            Sign In as Admin
          </button>
        </div>
      </div>
    );
  }

  const showToast = (msg: string, kind: 'success' | 'error') => {
    setError(kind === 'error' ? msg : '');
    setSuccess(kind === 'success' ? msg : '');
    window.setTimeout(() => {
      setError('');
      setSuccess('');
    }, 3500);
  };

  const startAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setView('form');
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      brand: product.brand,
      category: product.category,
      condition: product.condition || 'new',
      price: String(product.price),
      description: product.description,
      location: product.location || '',
      keywords: (product.keywords || []).join(', '),
      sellerName: product.seller?.name || '',
      sellerPhone: product.seller?.phone || '',
      status: product.status || 'available',
      images: [...product.images]
    });
    setError('');
    setView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const update = (patch: Partial<ProductForm>) => setForm(prev => ({ ...prev, ...patch }));

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!imageFiles.length) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of imageFiles) {
        const dataUrl = await fileToDataUrl(file);
        const res = await uploadApi.uploadImage(dataUrl);
        if (res.success && res.data?.url) uploaded.push(res.data.url);
      }
      if (uploaded.length) {
        update({ images: [...form.images, ...uploaded] });
        showToast(`${uploaded.length} image(s) uploaded`, 'success');
      }
    } catch (err: any) {
      showToast(err?.message || 'Image upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const addImageByUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    update({ images: [...form.images, url] });
    setImageUrlInput('');
  };

  const removeImage = (index: number) => {
    update({ images: form.images.filter((_, i) => i !== index) });
  };

  const validate = (): string => {
    if (!form.name.trim()) return 'Product title is required';
    if (!form.price.trim() || Number(form.price) <= 0) return 'Please enter a valid price';
    if (!form.category.trim()) return 'Category is required';
    if (!form.description.trim()) return 'Description is required';
    return '';
  };

  const handleSave = async () => {
    const validationError = validate();
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim(),
        category: form.category.trim().toLowerCase(),
        condition: form.condition,
        price: Number(form.price),
        description: form.description.trim(),
        location: form.location.trim(),
        keywords: form.keywords.split(',').map(k => k.trim()).filter(Boolean),
        seller: { name: form.sellerName.trim(), phone: form.sellerPhone.trim() },
        status: form.status,
        images: form.images,
        image: form.images[0] || ''
      };
      if (editingId) {
        await productApi.updateProduct(editingId, payload);
        showToast('Product updated successfully', 'success');
      } else {
        await productApi.createProduct(payload);
        showToast('Product added successfully — it is now live on the website', 'success');
      }
      setView('list');
      loadProducts();
      onProductsChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productApi.deleteProduct(deleteTarget.id);
      showToast('Product deleted permanently', 'success');
      setDeleteTarget(null);
      loadProducts();
      onProductsChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete product', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredList = products.filter(p => {
    const q = listQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const availableCount = products.filter(p => p.status !== 'sold').length;
  const soldCount = products.length - availableCount;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[#c0c1ff]/15 text-[#c0c1ff]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold font-display text-white">Admin Dashboard</h2>
            <p className="text-xs text-[#c7c4d7]">
              Signed in as <span className="text-[#c0c1ff] font-semibold">{userProfile?.email || 'admin'}</span> • {products.length} product(s)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* View tabs */}
          <div className="flex items-center gap-1 bg-[#101415] border border-[#464554]/40 rounded-2xl p-1">
            <button
              onClick={() => setView('list')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                view === 'list' || view === 'form'
                  ? 'bg-[#c0c1ff] text-[#1000a9]'
                  : 'text-[#c7c4d7] hover:text-white'
              }`}
            >
              Products
            </button>
            <button
              onClick={() => { setView('inbox'); loadMessages(); }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                view === 'inbox'
                  ? 'bg-[#c0c1ff] text-[#1000a9]'
                  : 'text-[#c7c4d7] hover:text-white'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" /> Inbox
              {unreadCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9px] leading-none ${
                    view === 'inbox' ? 'bg-[#1000a9] text-white' : 'bg-[#ffb783] text-black'
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {view === 'list' ? (
            <button
              onClick={startAdd}
              className="flex items-center justify-center gap-2 bg-[#c0c1ff] text-[#1000a9] px-6 py-3 rounded-2xl font-bold text-sm hover:bg-[#8083ff] hover:text-white transition-all shadow-lg active:scale-95"
            >
              <Plus className="w-4 h-4" /> Add New Product
            </button>
          ) : (
            <button
              onClick={() => setView('list')}
              className="flex items-center gap-2 text-sm font-bold text-[#c0c1ff] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Products
            </button>
          )}
        </div>
      </div>

      {/* Toasts */}
      {success && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4" /> {success}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-400 text-sm font-semibold">
          <X className="w-4 h-4" /> {error}
        </div>
      )}

      {/* ============ LIST VIEW ============ */}
      {view === 'list' && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#1d2022]/80 border border-[#464554]/30">
              <p className="text-2xl font-bold text-white">{products.length}</p>
              <p className="text-xs text-[#c7c4d7]">Total Products</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#1d2022]/80 border border-[#464554]/30">
              <p className="text-2xl font-bold text-emerald-400">{availableCount}</p>
              <p className="text-xs text-[#c7c4d7]">Available</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#1d2022]/80 border border-[#464554]/30">
              <p className="text-2xl font-bold text-[#ffb783]">{soldCount}</p>
              <p className="text-xs text-[#c7c4d7]">Sold</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-[#c7c4d7]" />
            <input
              value={listQuery}
              onChange={e => setListQuery(e.target.value)}
              placeholder="Search products in dashboard..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#1d2022] border border-[#464554]/40 text-sm text-white placeholder-[#c7c4d7]/50 focus:border-[#c0c1ff] outline-none"
            />
          </div>

          {/* Product list */}
          {loading ? (
            <div className="flex items-center justify-center py-20 text-[#c7c4d7]">
              <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading products...
            </div>
          ) : filteredList.length === 0 ? (
            <div className="text-center py-20 bg-[#1d2022]/40 rounded-3xl border border-[#464554]/30">
              <Package className="w-12 h-12 text-[#c7c4d7]/40 mx-auto mb-3" />
              <p className="text-lg font-bold text-[#c7c4d7]">
                {products.length === 0 ? 'No products found.' : 'No products match your search.'}
              </p>
              <p className="text-xs text-[#c7c4d7]/60 mt-1">
                {products.length === 0
                  ? 'Add your first product — it will appear instantly on the website.'
                  : 'Try a different search term.'}
              </p>
              {products.length === 0 && (
                <button
                  onClick={startAdd}
                  className="mt-5 bg-[#c0c1ff] text-[#1000a9] px-6 py-2.5 rounded-full text-xs font-bold hover:bg-[#8083ff] hover:text-white transition-all"
                >
                  <Plus className="w-3.5 h-3.5 inline mr-1" /> Add First Product
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredList.map(product => (
                <div
                  key={product.id}
                  className="bg-[#1d2022]/80 border border-[#464554]/30 rounded-2xl p-4 flex items-center gap-4 hover:border-[#c0c1ff]/40 transition-all"
                >
                  <div className="w-16 h-16 rounded-xl bg-[#101415] border border-[#464554]/30 flex items-center justify-center overflow-hidden shrink-0">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="max-h-full object-contain" />
                    ) : (
                      <Package className="w-6 h-6 text-[#c7c4d7]/50" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-white text-sm truncate">{product.name}</h4>
                      {product.status === 'sold' ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#ffb783]/15 text-[#ffb783] text-[10px] font-bold uppercase">Sold</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold uppercase">Available</span>
                      )}
                    </div>
                    <p className="text-xs text-[#c7c4d7]/80 truncate mt-0.5">
                      {product.brand} • {product.category} • {product.condition}
                      {product.location ? ` • ${product.location}` : ''}
                    </p>
                    <p className="text-sm font-bold text-[#c0c1ff] mt-0.5">${product.price}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => startEdit(product)}
                      className="p-2.5 rounded-xl bg-[#c0c1ff]/15 text-[#c0c1ff] hover:bg-[#c0c1ff] hover:text-[#1000a9] transition-all"
                      title="Edit product"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(product)}
                      className="p-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-all"
                      title="Delete product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ============ INBOX VIEW (User Messages) ============ */}
      {view === 'inbox' && (
        <div className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-6 md:p-8 shadow-xl space-y-5">
          <div>
            <h3 className="text-lg font-bold font-display text-white">Inbox</h3>
            <p className="text-xs text-[#c7c4d7]">
              Messages sent by customers from the product pages. {unreadCount > 0 ? (
                <span className="text-[#ffb783] font-semibold">{unreadCount} unread</span>
              ) : 'All caught up.'}
            </p>
          </div>

          {messagesLoading ? (
            <div className="flex items-center justify-center py-16 text-[#c7c4d7]">
              <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-16 bg-[#101415]/50 rounded-2xl border border-[#464554]/30">
              <Inbox className="w-12 h-12 text-[#c7c4d7]/40 mx-auto mb-3" />
              <p className="text-lg font-bold text-[#c7c4d7]">Inbox is empty</p>
              <p className="text-xs text-[#c7c4d7]/60 mt-1">
                When a customer sends a message from a product page, it will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map(msg => (
                <div
                  key={msg._id}
                  className={`border rounded-2xl p-4 transition-all ${
                    msg.read
                      ? 'bg-[#101415]/50 border-[#464554]/30'
                      : 'bg-[#c0c1ff]/5 border-[#c0c1ff]/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        msg.read
                          ? 'bg-[#464554]/30 text-[#c7c4d7]'
                          : 'bg-[#c0c1ff] text-[#1000a9]'
                      }`}
                    >
                      {(msg.from?.name || '?').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-white text-sm">{msg.from?.name || 'Unknown user'}</h4>
                        {!msg.read && (
                          <span className="px-2 py-0.5 rounded-full bg-[#c0c1ff] text-[#1000a9] text-[9px] font-bold uppercase">
                            New
                          </span>
                        )}
                        <span className="text-[10px] text-[#c7c4d7]/60 ml-auto">{formatTime(msg.createdAt)}</span>
                      </div>
                      <p className="text-xs text-[#c7c4d7]/80">{msg.from?.email}</p>
                      {msg.productName && (
                        <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-[#c0c1ff]/10 text-[#c0c1ff] text-[10px] font-semibold">
                          <Package className="w-3 h-3" /> about: {msg.productName}
                        </span>
                      )}
                      <p className="text-sm text-[#e0e3e5] mt-2 whitespace-pre-wrap">{msg.message}</p>

                      {msg.replies && msg.replies.length > 0 && (
                        <div className="mt-3 space-y-2 pl-3 border-l-2 border-[#c0c1ff]/40">
                          {msg.replies.map((r: any) => (
                            <div key={r._id} className="rounded-xl bg-[#c0c1ff]/10 px-3 py-2">
                              <p className="text-[10px] font-bold text-[#c0c1ff] uppercase">
                                Your reply • {formatTime(r.createdAt)}
                              </p>
                              <p className="text-sm text-[#e0e3e5] mt-0.5 whitespace-pre-wrap">{r.message}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {replyFor === msg._id && (
                        <div className="mt-3 space-y-2">
                          <textarea
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            rows={2}
                            placeholder={`Reply to ${msg.from?.name || 'customer'}...`}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#101415] border border-[#464554]/40 text-sm text-white placeholder-[#c7c4d7]/50 focus:border-[#c0c1ff] outline-none resize-y"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => sendReply(msg)}
                              disabled={replySending || !replyText.trim()}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#c0c1ff] text-[#1000a9] text-[11px] font-bold hover:bg-[#8083ff] hover:text-white transition-all disabled:opacity-50"
                            >
                              {replySending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                              Send Reply
                            </button>
                            <button
                              onClick={() => { setReplyFor(null); setReplyText(''); }}
                              className="px-4 py-2 rounded-xl text-[11px] font-bold text-[#c7c4d7] border border-[#464554]/40 hover:text-white transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => { setReplyFor(replyFor === msg._id ? null : msg._id); setReplyText(''); }}
                          className="px-3 py-1.5 rounded-lg bg-[#c0c1ff]/15 text-[#c0c1ff] text-[11px] font-bold hover:bg-[#c0c1ff] hover:text-[#1000a9] transition-all"
                        >
                          Reply
                        </button>
                        {!msg.read && (
                          <button
                            onClick={() => markRead(msg._id)}
                            className="px-3 py-1.5 rounded-lg bg-[#c0c1ff]/15 text-[#c0c1ff] text-[11px] font-bold hover:bg-[#c0c1ff] hover:text-[#1000a9] transition-all"
                          >
                            Mark as Read
                          </button>
                        )}
                        <button
                          onClick={() => deleteMessage(msg._id)}
                          className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-[11px] font-bold hover:bg-red-500 hover:text-white transition-all"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============ FORM VIEW (Add / Edit) ============ */}
      {view === 'form' && (
        <div className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
          <div>
            <h3 className="text-lg font-bold font-display text-white">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h3>
            <p className="text-xs text-[#c7c4d7]">
              Changes are saved to the database and appear on the website instantly.
            </p>
          </div>

          {/* Title & Brand */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Product Title *</label>
              <input
                className={inputClass}
                value={form.name}
                onChange={e => update({ name: e.target.value })}
                placeholder="e.g. iPhone 15 Pro — 256GB"
              />
            </div>
            <div>
              <label className={labelClass}>Brand</label>
              <input
                className={inputClass}
                value={form.brand}
                onChange={e => update({ brand: e.target.value })}
                placeholder="e.g. Apple, Samsung, Sony..."
              />
            </div>
          </div>

          {/* Category, Condition, Price */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Category *</label>
              <input
                className={inputClass}
                list="category-options"
                value={form.category}
                onChange={e => update({ category: e.target.value })}
                placeholder="e.g. smartphones"
              />
              <datalist id="category-options">
                {CATEGORIES.map(c => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div>
              <label className={labelClass}>Condition</label>
              <select
                className={inputClass}
                value={form.condition}
                onChange={e => update({ condition: e.target.value })}
              >
                {CONDITIONS.map(c => (
                  <option key={c} value={c}>{c.replace(/-/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Price (USD) *</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                value={form.price}
                onChange={e => update({ price: e.target.value })}
                placeholder="e.g. 549"
              />
            </div>
          </div>

          {/* Location, Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                <MapPin className="w-3 h-3 inline mr-1" /> Location
              </label>
              <input
                className={inputClass}
                value={form.location}
                onChange={e => update({ location: e.target.value })}
                placeholder="e.g. Lahore, Pakistan"
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => update({ status: 'available' })}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                    form.status === 'available'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                      : 'bg-[#101415] text-[#c7c4d7] border-[#464554]/40'
                  }`}
                >
                  Available
                </button>
                <button
                  type="button"
                  onClick={() => update({ status: 'sold' })}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                    form.status === 'sold'
                      ? 'bg-[#ffb783]/20 text-[#ffb783] border-[#ffb783]/50'
                      : 'bg-[#101415] text-[#c7c4d7] border-[#464554]/40'
                  }`}
                >
                  Sold
                </button>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className={labelClass}>Description *</label>
            <textarea
              className={`${inputClass} min-h-28 resize-y`}
              value={form.description}
              onChange={e => update({ description: e.target.value })}
              placeholder="Describe the product, its condition, accessories, warranty..."
            />
          </div>

          {/* Keywords */}
          <div>
            <label className={labelClass}>Search Keywords (comma separated)</label>
            <input
              className={inputClass}
              value={form.keywords}
              onChange={e => update({ keywords: e.target.value })}
              placeholder="e.g. 5G, Face ID, 256GB, like new"
            />
            <p className="text-[10px] text-[#c7c4d7]/60 mt-1">Used by search — match on title, brand, category and keywords.</p>
          </div>

          {/* Seller */}
          <div className="border border-[#464554]/30 rounded-2xl p-4 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#c0c1ff]">Seller Information</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Seller Name</label>
                <input
                  className={inputClass}
                  value={form.sellerName}
                  onChange={e => update({ sellerName: e.target.value })}
                  placeholder="e.g. Ahmed Ali"
                />
              </div>
              <div>
                <label className={labelClass}>Phone / WhatsApp (with country code)</label>
                <input
                  className={inputClass}
                  value={form.sellerPhone}
                  onChange={e => update({ sellerPhone: e.target.value })}
                  placeholder="e.g. +923001234567"
                />
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="border border-[#464554]/30 rounded-2xl p-4 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#c0c1ff]">
              Product Images ({form.images.length})
            </p>

            {form.images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {form.images.map((img, i) => (
                  <div key={i} className="relative aspect-square rounded-xl bg-[#101415] border border-[#464554]/40 overflow-hidden group">
                    <img src={img} alt={`Product ${i + 1}`} className="w-full h-full object-contain" />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white hover:bg-red-500 transition-colors"
                      title="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#c0c1ff] text-[#1000a9] text-[9px] font-bold uppercase">
                        Main
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={e => handleFiles(e.target.files)}
                className="hidden"
                id="product-images-input"
              />
              <label
                htmlFor="product-images-input"
                className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#c0c1ff]/15 text-[#c0c1ff] border border-[#c0c1ff]/40 hover:bg-[#c0c1ff] hover:text-[#1000a9] text-sm font-bold transition-all cursor-pointer ${
                  uploading ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                {uploading ? 'Uploading...' : 'Upload Images'}
              </label>

              <div className="flex flex-1 gap-2">
                <input
                  className={inputClass}
                  value={imageUrlInput}
                  onChange={e => setImageUrlInput(e.target.value)}
                  placeholder="Or paste an image URL"
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addImageByUrl(); } }}
                />
                <button
                  type="button"
                  onClick={addImageByUrl}
                  className="px-4 rounded-xl bg-[#101415] border border-[#464554]/40 text-[#c7c4d7] hover:text-[#c0c1ff] hover:border-[#c0c1ff]/50 transition-all"
                  title="Add image from URL"
                >
                  <Link2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-[10px] text-[#c7c4d7]/60">Upload multiple images — the first one becomes the main photo.</p>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center justify-center gap-2 bg-[#c0c1ff] text-[#1000a9] px-8 py-3.5 rounded-2xl font-bold text-sm hover:bg-[#8083ff] hover:text-white transition-all shadow-lg active:scale-95 disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Product'}
            </button>
            <button
              onClick={() => setView('list')}
              className="px-8 py-3.5 rounded-2xl text-sm font-bold text-[#c7c4d7] border border-[#464554]/40 hover:text-white transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#1d2022] border border-[#464554]/50 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/10 text-red-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white">Delete Product?</h3>
            </div>
            <p className="text-sm text-[#c7c4d7]">
              "<span className="text-white font-semibold">{deleteTarget.name}</span>" will be permanently removed from the website and database. This cannot be undone.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-500 text-white py-2.5 rounded-xl text-xs font-bold hover:bg-red-600 transition-all disabled:opacity-60 flex items-center justify-center gap-1.5"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-[#c7c4d7] border border-[#464554]/40 hover:text-white transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
