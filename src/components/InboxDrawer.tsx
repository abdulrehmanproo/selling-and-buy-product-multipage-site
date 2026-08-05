import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Inbox, Loader2, MessageCircle, Package, Send, Trash2, X } from 'lucide-react';
import { messageApi } from '../services/api';

interface InboxDrawerProps {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
  userProfile: { _id?: string; name: string; email: string; role?: string } | null;
  onUnreadChange: (count: number) => void;
}

const formatTime = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};

export const InboxDrawer: React.FC<InboxDrawerProps> = ({ open, onClose, isAdmin, userProfile, onUnreadChange }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);

  // Ref (not state) so `load` stays stable — a state dependency here was
  // causing an infinite reload loop (open effect reset -> load identity
  // changed -> effect re-ran -> reset again -> endless "Loading...").
  const hasLoadedRef = useRef(false);

  const load = useCallback(() => {
    if (!hasLoadedRef.current) setLoading(true);
    const req = isAdmin ? messageApi.getAll() : messageApi.getMine();
    req
      .then(res => {
        if (res.success && Array.isArray(res.data)) {
          setMessages(res.data);
          hasLoadedRef.current = true;
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAdmin]);

  useEffect(() => {
    if (!open) return;
    hasLoadedRef.current = false;
    setText('');
    setReplyFor(null);
    load();
    // Mark all incoming as read when the inbox opens
    messageApi
      .readAll()
      .then(() => messageApi.getUnreadCount())
      .then(res => onUnreadChange(res?.count || 0))
      .catch(() => {});
    // Refresh data + unread badge while the inbox is open
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [open, load, onUnreadChange]);

  const send = async () => {
    const value = text.trim();
    if (!value) return;
    setSending(true);
    setError('');
    try {
      const res = await messageApi.send({ message: value, subject: 'General enquiry' });
      if (res.success && res.data) {
        setMessages(prev => [res.data, ...prev]);
        setText('');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const sendReply = async (msg: any) => {
    const value = replyText.trim();
    if (!value) return;
    setReplySending(true);
    try {
      const res = await messageApi.reply(msg._id, value);
      if (res.success && res.data) {
        setReplyFor(null);
        setReplyText('');
        load();
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send reply');
    } finally {
      setReplySending(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await messageApi.remove(id);
      setMessages(prev => prev.filter(m => m._id !== id));
    } catch { /* ignore */ }
  };

  const myRole = userProfile?.role;
  // Role-based detection is bulletproof — works even when ids don't line up
  const ownMessage = (m: any) => m.from?.role === myRole;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-[#191c1e] border-l border-[#464554]/40 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between p-4 border-b border-[#464554]/30">
          <div className="flex items-center gap-2">
            <Inbox className="w-5 h-5 text-[#c0c1ff]" />
            <h3 className="font-bold text-lg text-white">{isAdmin ? 'Inbox' : 'My Messages'}</h3>
            <span className="text-[10px] text-[#c7c4d7]">{isAdmin ? 'Customer messages' : 'Chat with LuxeMobile'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#c7c4d7] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="px-4 pt-3 text-xs text-red-400">{error}</p>}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-[#c7c4d7]">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading...
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12">
              <Inbox className="w-10 h-10 text-[#c7c4d7]/40 mx-auto mb-2" />
              <p className="text-sm font-bold text-[#c7c4d7]">{isAdmin ? 'Inbox is empty' : 'No messages yet'}</p>
              <p className="text-xs text-[#c7c4d7]/60 mt-1">
                {isAdmin
                  ? 'When a customer sends a message, it appears here.'
                  : 'Send a message and the owner will reply here.'}
              </p>
            </div>
          ) : isAdmin ? (
            messages.map(msg => (
              <div
                key={msg._id}
                className={`border rounded-2xl p-4 transition-all ${
                  msg.read ? 'bg-[#101415]/50 border-[#464554]/30' : 'bg-[#c0c1ff]/5 border-[#c0c1ff]/40'
                }`}
              >
                {/* Thread header — the customer */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="w-8 h-8 rounded-full bg-[#c0c1ff]/20 text-[#c0c1ff] font-bold flex items-center justify-center text-[10px] shrink-0 overflow-hidden">
                    {msg.from?.avatar ? (
                      <img src={msg.from.avatar} alt={msg.from.name || 'User'} className="w-full h-full object-cover" />
                    ) : (
                      (msg.from?.name || '?').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white text-sm truncate">{msg.from?.name || 'Unknown user'}</p>
                    <p className="text-[10px] text-[#c7c4d7]/70 truncate">{msg.from?.email}</p>
                  </div>
                  {!msg.read && (
                    <span className="px-2 py-0.5 rounded-full bg-[#c0c1ff] text-[#1000a9] text-[9px] font-bold uppercase">New</span>
                  )}
                  <span className="text-[10px] text-[#c7c4d7]/60">{formatTime(msg.createdAt)}</span>
                </div>

                {msg.productName && (
                  <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full bg-[#c0c1ff]/10 text-[#c0c1ff] text-[10px] font-semibold">
                    <Package className="w-3 h-3" /> {msg.productName}
                  </span>
                )}

                {/* WhatsApp-style conversation: customer left, you right */}
                <div className="mt-3 space-y-2">
                  {[msg, ...(msg.replies || [])].map(m => {
                    const mine = m.from?.role === myRole;
                    return (
                      <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm ${
                            mine
                              ? 'bg-[#c0c1ff] text-[#1000a9]'
                              : 'bg-[#101415] border border-[#464554]/40 text-[#e0e3e5]'
                          }`}
                        >
                          <p className={`font-bold text-[9px] uppercase tracking-wider ${mine ? 'text-[#1000a9]/70' : 'text-[#c0c1ff]/70'}`}>
                            {mine ? 'Admin' : 'User'}
                          </p>
                          <p className="whitespace-pre-wrap">{m.message}</p>
                          <p className="text-[9px] opacity-60 mt-1">{formatTime(m.createdAt)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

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
                        type="button"
                        onClick={() => sendReply(msg)}
                        disabled={replySending || !replyText.trim()}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#c0c1ff] text-[#1000a9] text-[11px] font-bold hover:bg-[#8083ff] hover:text-white transition-all disabled:opacity-50"
                      >
                        {replySending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        Send Reply
                      </button>
                      <button
                        type="button"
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
                    type="button"
                    onClick={() => { setReplyFor(replyFor === msg._id ? null : msg._id); setReplyText(''); }}
                    className="px-3 py-1.5 rounded-lg bg-[#c0c1ff]/15 text-[#c0c1ff] text-[11px] font-bold hover:bg-[#c0c1ff] hover:text-[#1000a9] transition-all"
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(msg._id)}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 text-[11px] font-bold hover:bg-red-500 hover:text-white transition-all"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          ) : (
            <>
              {messages.map(m => {
                const mine = ownMessage(m);
                return (
                  <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm ${
                        mine
                          ? 'bg-[#c0c1ff] text-[#1000a9]'
                          : 'bg-[#101415] border border-[#464554]/40 text-[#e0e3e5]'
                      }`}
                    >
                      <p className={`font-bold text-[9px] uppercase tracking-wider ${mine ? 'text-[#1000a9]/70' : 'text-[#c0c1ff]/70'}`}>
                        {mine ? 'User' : 'Admin'}
                      </p>
                      <p className="whitespace-pre-wrap">{m.message}</p>
                      {m.productName && (
                        <p className="text-[10px] mt-1 inline-flex items-center gap-1 opacity-70">
                          <Package className="w-3 h-3" /> {m.productName}
                        </p>
                      )}
                      <p className="text-[9px] opacity-60 mt-1">{formatTime(m.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        <div className="p-4 border-t border-[#464554]/30">
          {!isAdmin ? (
            <div className="flex gap-2">
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={2}
                placeholder="Type your message to LuxeMobile..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#101415] border border-[#464554]/40 text-sm text-white placeholder-[#c7c4d7]/50 focus:border-[#c0c1ff] outline-none resize-none"
              />
              <button
                type="button"
                onClick={send}
                disabled={sending || !text.trim()}
                className="self-end p-3 rounded-xl bg-[#c0c1ff] text-[#1000a9] hover:bg-[#8083ff] hover:text-white transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center"
                title="Send message"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#c7c4d7]/70 flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5" /> Click <b className="text-[#c0c1ff]">Reply</b> on any message to answer the customer.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
