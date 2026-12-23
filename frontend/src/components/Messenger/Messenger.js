"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./Messenger.module.css";

const POLL_MS = 4000; // how often to check for new messages while the page is open
const MAX_LENGTH = 2000;

// GET/POST one of our /api/messages routes; a lost login sends the user to /login
async function callApi(router, url, options) {
  const res = await fetch(url, { cache: "no-store", ...options });
  if (res.status === 401) {
    router.replace("/login");
    return new Promise(() => {}); // the page is going away
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

const initial = (name) => (name?.[0] ?? "?").toUpperCase();

const formatTime = (value) =>
  new Date(value).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });

// "Today", "Yesterday", or a date, for the separators in a conversation
function dayLabel(value) {
  const d = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

// short time for the contact list: "3:05 pm" today, otherwise "21 Dec"
function listTime(value) {
  const d = new Date(value);
  return d.toDateString() === new Date().toDateString()
    ? formatTime(d)
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function Messenger({ initialContacts, initialWith }) {
  const router = useRouter();
  const [contacts, setContacts] = useState(initialContacts);
  const [selectedId, setSelectedId] = useState(
    initialContacts.some((c) => c._id === initialWith) ? initialWith : null
  );
  const [thread, setThread] = useState(null); // { user, messages } of the open conversation
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  // the open conversation, for the timer and for answers that arrive late (set together with selectedId)
  const selectedRef = useRef(selectedId);

  const loadContacts = useCallback(async () => {
    try {
      const data = await callApi(router, "/api/messages/contacts");
      setContacts(data.contacts);
    } catch {
      // keep showing the last list; the next check tries again
    }
  }, [router]);

  const loadThread = useCallback(async (id) => {
    try {
      const data = await callApi(router, `/api/messages/${id}`);
      // ignore a late answer for a conversation that is no longer open
      if (selectedRef.current !== id) return;
      setThread((current) => {
        // keep messages still being sent, so they don't flicker away
        const sending = current?.user._id === id ? current.messages.filter((m) => m.pending) : [];
        return { user: data.user, messages: [...data.messages, ...sending] };
      });
      // opening a conversation marks it read
      setContacts((list) => list.map((c) => (c._id === id ? { ...c, unread: 0 } : c)));
    } catch (err) {
      if (selectedRef.current === id) setError(err.message);
    }
  }, [router]);

  // keep the list and the open conversation fresh while the tab is visible
  useEffect(() => {
    function tick() {
      if (document.hidden) return;
      loadContacts();
      if (selectedRef.current) loadThread(selectedRef.current);
    }
    const first = setTimeout(tick, 0); // the conversation from the URL, straight away
    const timer = setInterval(tick, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [loadContacts, loadThread]);

  // stay at the newest message when messages arrive
  const messageCount = thread?.messages.length ?? 0;
  useLayoutEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messageCount, thread?.user._id]);

  function openConversation(id) {
    if (id === selectedId) return;
    selectedRef.current = id;
    setSelectedId(id);
    setThread(null);
    setError(null);
    setText("");
    router.replace(`/messages?with=${id}`, { scroll: false });
    loadThread(id);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  async function send(e) {
    e?.preventDefault();
    const body = text.trim();
    const to = selectedId;
    if (!body || !to) return;

    // show it straight away; it is confirmed (or marked failed) when the server answers
    const tempId = `temp-${Date.now()}`;
    const draft = { _id: tempId, text: body, createdAt: new Date().toISOString(), readAt: null, mine: true, pending: true };
    setThread((t) => (t ? { ...t, messages: [...t.messages, draft] } : t));
    setText("");
    setError(null);

    try {
      const data = await callApi(router, `/api/messages/${to}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: body }),
      });
      setThread((t) =>
        t?.user._id === to ? { ...t, messages: t.messages.map((m) => (m._id === tempId ? data.message : m)) } : t
      );
      loadContacts(); // moves this person to the top of the list
    } catch (err) {
      setThread((t) => (t ? { ...t, messages: t.messages.filter((m) => m._id !== tempId) } : t));
      setText(body); // give the text back so nothing is lost
      setError(`Not sent: ${err.message}`);
    }
  }

  // Enter sends, Shift+Enter starts a new line
  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  }

  const q = query.trim().toLowerCase();
  const visibleContacts = q
    ? contacts.filter((c) => c.username.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q))
    : contacts;
  const selected = contacts.find((c) => c._id === selectedId);
  const messages = thread?.messages ?? [];
  const lastMine = [...messages].reverse().find((m) => m.mine && !m.pending);

  return (
    <div className={styles.messenger}>
      {/* left: people */}
      <aside className={`${styles.sidebar} ${selectedId ? styles.hideOnMobile : ""}`}>
        <div className={styles.searchBox}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people…"
            aria-label="Search people"
            className={styles.search}
          />
        </div>

        {contacts.length === 0 ? (
          <p className={styles.emptyList}>No other users yet. Ask your colleagues to create an account.</p>
        ) : visibleContacts.length === 0 ? (
          <p className={styles.emptyList}>Nobody matches “{query}”.</p>
        ) : (
          <ul className={styles.contacts}>
            {visibleContacts.map((c) => (
              <li key={c._id}>
                <button
                  type="button"
                  className={c._id === selectedId ? `${styles.contact} ${styles.contactActive}` : styles.contact}
                  onClick={() => openConversation(c._id)}
                  aria-current={c._id === selectedId ? "true" : undefined}
                >
                  <span className={styles.avatar} aria-hidden="true">{initial(c.username)}</span>
                  <span className={styles.contactText}>
                    <span className={styles.contactTop}>
                      <span className={styles.contactName}>{c.username}</span>
                      {c.lastMessage && <span className={styles.contactTime}>{listTime(c.lastMessage.createdAt)}</span>}
                    </span>
                    <span className={styles.contactBottom}>
                      <span className={c.unread ? `${styles.preview} ${styles.previewUnread}` : styles.preview}>
                        {c.lastMessage ? `${c.lastMessage.mine ? "You: " : ""}${c.lastMessage.text}` : c.email}
                      </span>
                      {c.unread > 0 && (
                        <span className={styles.unread} aria-label={`${c.unread} unread`}>
                          {c.unread}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* right: the conversation */}
      <section className={`${styles.chat} ${selectedId ? "" : styles.hideOnMobile}`}>
        {!selected ? (
          <div className={styles.placeholder}>
            <p className={styles.placeholderTitle}>Your messages</p>
            <p>Pick someone on the left to start chatting.</p>
          </div>
        ) : (
          <>
            <header className={styles.chatHeader}>
              <button
                type="button"
                className={styles.back}
                onClick={() => {
                  selectedRef.current = null;
                  setSelectedId(null);
                  router.replace("/messages", { scroll: false });
                }}
                aria-label="Back to people"
              >
                ←
              </button>
              <span className={styles.avatar} aria-hidden="true">{initial(selected.username)}</span>
              <div>
                <h2 className={styles.chatName}>{selected.username}</h2>
                <p className={styles.chatEmail}>{selected.email}</p>
              </div>
            </header>

            <div className={styles.messages} ref={listRef} aria-live="polite">
              {!thread ? (
                <p className={styles.note}>Loading…</p>
              ) : messages.length === 0 ? (
                <p className={styles.note}>No messages yet. Say hello to {selected.username}!</p>
              ) : (
                messages.map((m, i) => {
                  const showDay = i === 0 || dayLabel(m.createdAt) !== dayLabel(messages[i - 1].createdAt);
                  return (
                    <div key={m._id} className={styles.messageGroup}>
                      {showDay && <p className={styles.day}>{dayLabel(m.createdAt)}</p>}
                      <div className={m.mine ? `${styles.bubbleRow} ${styles.mine}` : styles.bubbleRow}>
                        <div className={m.pending ? `${styles.bubble} ${styles.pending}` : styles.bubble}>
                          <p className={styles.text}>{m.text}</p>
                          <span className={styles.time}>
                            {m.pending ? "Sending…" : formatTime(m.createdAt)}
                          </span>
                        </div>
                      </div>
                      {m === lastMine && m.readAt && <p className={styles.seen}>Seen {formatTime(m.readAt)}</p>}
                    </div>
                  );
                })
              )}
            </div>

            {error && <p className={styles.error} role="alert">{error}</p>}

            <form className={styles.composer} onSubmit={send}>
              <textarea
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Message ${selected.username}…`}
                aria-label={`Message ${selected.username}`}
                maxLength={MAX_LENGTH}
                rows={1}
                className={styles.input}
              />
              <button type="submit" className={styles.send} disabled={!text.trim()}>
                Send
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
