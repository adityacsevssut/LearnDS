import { CloseIcon, NewChatIcon, SidebarIcon, TrashIcon } from "./Icons";

export function Sidebar({
  isOpen,
  width,
  isResizing,
  chats,
  activeChatId,
  onClose,
  onResizeStart,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isOpen ? "open" : "closed"} ${
          isResizing ? "resizing" : ""
        }`}
        style={{ "--sidebar-width": `${width}px` }}
        aria-hidden={!isOpen}
      >
        <div className="sidebar-inner">
          <div className="sidebar-header">
            <button
              type="button"
              className="icon-btn desktop-only"
              onClick={onClose}
              title="Close sidebar (Ctrl+B)"
              aria-label="Close sidebar"
            >
              <SidebarIcon size={18} />
            </button>

            <button
              type="button"
              className="new-chat-btn"
              onClick={onNewChat}
              title="New chat"
            >
              <NewChatIcon size={16} />
              <span>New chat</span>
            </button>

            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={onClose}
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <div className="sidebar-section-label">Chats</div>

          <nav className="chat-list" aria-label="Chat history">
            {chats.length === 0 ? (
              <p className="empty-history">No previous chats yet</p>
            ) : (
              chats.map((chat) => {
                const isActive = chat.id === activeChatId;
                return (
                  <div
                    key={chat.id}
                    className={`chat-item ${isActive ? "active" : ""}`}
                  >
                    <button
                      type="button"
                      className="chat-item-btn"
                      onClick={() => onSelectChat(chat.id)}
                      title={chat.title}
                    >
                      <span className="chat-item-title">{chat.title}</span>
                    </button>
                    <button
                      type="button"
                      className="chat-delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                      }}
                      title="Delete chat"
                      aria-label={`Delete ${chat.title}`}
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </nav>
        </div>

        {isOpen && (
          <div
            className="sidebar-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize or drag to close sidebar"
            title="Drag to resize or drag left to close"
            onPointerDown={onResizeStart}
          />
        )}
      </aside>
    </>
  );
}
