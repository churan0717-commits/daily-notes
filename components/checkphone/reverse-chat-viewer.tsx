"use client";

import { useEffect, useMemo, useState } from "react";
import { reverseAllowedSessions } from "@/lib/reverse-phone-actions";
import type { ReverseChatControl, ReverseScope } from "@/lib/reverse-phone-types";
import { loadChatMessages, type ChatMessage, type ChatSession } from "@/lib/chat-storage";
import { loadCharacters } from "@/lib/character-storage";
import { WalletPanel } from "@/components/chat/wallet-panel";
import { UserProfilePanel } from "@/components/chat/user-profile-panel";

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function formatMediaPlaceholder(mediaType?: string): string {
  if (!mediaType) return "";
  if (mediaType.toLowerCase().includes("image")) return "[图片]";
  return "[媒体消息]";
}

export function ReverseChatViewer({
  characterId,
  scope,
  control,
  onClose,
}: {
  characterId: string;
  scope: ReverseScope;
  control: ReverseChatControl;
  onClose: () => void;
}) {
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const handleUpdate = () => {
      setRevision((prev) => prev + 1);
    };
    window.addEventListener("chat-messages-updated", handleUpdate);
    return () => {
      window.removeEventListener("chat-messages-updated", handleUpdate);
    };
  }, []);

  const sessions = useMemo<ChatSession[]>(() => {
    const list = reverseAllowedSessions(characterId, scope);
    return [...list].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }, [characterId, scope.key, scope.chatAccountId, revision]);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    () => sessions[0]?.id ?? null
  );

  const charactersMap = useMemo(() => {
    const chars = loadCharacters();
    const map = new Map<string, { id: string; name: string; avatar?: string }>();
    for (const c of chars) {
      map.set(c.id, { id: c.id, name: c.name, avatar: c.avatar ?? undefined });
    }
    return map;
  }, [revision]);

  if (control.page === "wallet") {
    return <WalletPanel onBack={onClose} onNavigateTab={() => {}} />;
  }

  if (control.page === "me") {
    return <UserProfilePanel onClose={onClose} />;
  }

  const isControlledSession = Boolean(
    control.sessionId && sessions.some((s) => s.id === control.sessionId)
  );
  const openSessionId = isControlledSession ? control.sessionId! : selectedSessionId;
  const openSession = sessions.find((s) => s.id === openSessionId) ?? null;

  const messages: ChatMessage[] = useMemo(() => {
    if (!openSession) return [];
    return loadChatMessages(openSession.id).filter((m) => m.role !== "system");
  }, [openSession, revision]);

  if (sessions.length === 0) {
    return (
      <div
        className="rp-chat-viewer"
        style={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f5f5f4",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#78716c",
          fontSize: "14px",
        }}
      >
        没有可查看的会话
      </div>
    );
  }

  if (!openSession) {
    return (
      <div
        className="rp-chat-viewer"
        style={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#f5f5f4",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            backgroundColor: "#ffffff",
            borderBottom: "1px solid #e7e5e4",
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              border: "none",
              background: "transparent",
              fontSize: "20px",
              lineHeight: 1,
              cursor: "pointer",
              color: "#1c1917",
              padding: "0 4px",
            }}
            aria-label="返回"
          >
            ‹
          </button>
          <span style={{ fontSize: "15px", fontWeight: 600, color: "#1c1917" }}>
            消息
          </span>
          <span style={{ width: "20px" }} />
        </div>

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {sessions.map((session) => {
            const contact = charactersMap.get(session.contactId);
            const name = contact?.name || "未知联系人";
            const avatar = contact?.avatar;
            const sessionMessages = loadChatMessages(session.id).filter(
              (m) => m.role !== "system"
            );
            const lastMsg = sessionMessages[sessionMessages.length - 1];
            let preview = "";
            if (lastMsg) {
              if (lastMsg.content) {
                preview =
                  lastMsg.content.length > 40
                    ? `${lastMsg.content.slice(0, 40)}...`
                    : lastMsg.content;
              } else if (lastMsg.mediaType) {
                preview = "[媒体消息]";
              }
            }

            return (
              <div
                key={session.id}
                onClick={() => setSelectedSessionId(session.id)}
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "12px",
                  padding: "12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  cursor: "pointer",
                  boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
                }}
              >
                {avatar ? (
                  <img
                    src={avatar}
                    alt={name}
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "8px",
                      objectFit: "cover",
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "8px",
                      backgroundColor: "#e7e5e4",
                      color: "#57534e",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "16px",
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {name.slice(0, 1)}
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "15px",
                        fontWeight: 500,
                        color: "#1c1917",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {name}
                    </span>
                    <span style={{ fontSize: "12px", color: "#a8a29e", flexShrink: 0 }}>
                      {formatTime(session.updatedAt)}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: "13px",
                      color: "#78716c",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {preview || "暂无消息"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const activeContact = charactersMap.get(openSession.contactId);
  const activeName = activeContact?.name || "未知联系人";

  return (
    <div
      className="rp-chat-viewer"
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#f5f5f4",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e7e5e4",
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => {
            if (isControlledSession) {
              onClose();
            } else {
              setSelectedSessionId(null);
            }
          }}
          style={{
            border: "none",
            background: "transparent",
            fontSize: "20px",
            lineHeight: 1,
            cursor: "pointer",
            color: "#1c1917",
            padding: "0 4px",
          }}
          aria-label="返回"
        >
          ‹
        </button>
        <span
          style={{
            fontSize: "15px",
            fontWeight: 600,
            color: "#1c1917",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {activeName}
        </span>
        <span style={{ width: "20px" }} />
      </div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "12px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const displayText = msg.content || formatMediaPlaceholder(msg.mediaType);

          return (
            <div
              key={msg.id}
              style={{
                display: "flex",
                justifyContent: isUser ? "flex-end" : "flex-start",
              }}
            >
              <div
                title={formatTime(msg.createdAt)}
                style={{
                  backgroundColor: isUser ? "#95ec69" : "#ffffff",
                  color: "#1c1917",
                  maxWidth: "75%",
                  padding: "8px 12px",
                  borderRadius: "10px",
                  fontSize: "14px",
                  lineHeight: 1.45,
                  wordBreak: "break-word",
                  whiteSpace: "pre-wrap",
                  boxShadow: "0 1px 1px rgba(0, 0, 0, 0.04)",
                }}
              >
                {displayText}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          backgroundColor: "#ffffff",
          borderTop: "1px solid #e7e5e4",
          padding: "10px 12px",
          flexShrink: 0,
        }}
      >
        {(control.typing || control.sending) && (
          <div
            style={{
              fontSize: "12px",
              color: "#78716c",
              marginBottom: "6px",
              paddingLeft: "2px",
            }}
          >
            {control.sending ? "发送中…" : "对方正在输入…"}
          </div>
        )}
        <div
          aria-disabled="true"
          style={{
            backgroundColor: "#f5f5f4",
            borderRadius: "8px",
            padding: "8px 12px",
            fontSize: "14px",
            color: control.draft ? "#1c1917" : "#a8a29e",
            minHeight: "36px",
            display: "flex",
            alignItems: "center",
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          {control.draft ? control.draft : "消息"}
        </div>
      </div>
    </div>
  );
}