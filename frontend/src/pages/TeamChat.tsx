
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TeamChat.css";

const API = "http://localhost:5002/api";

interface Team {
    id: number;
    team_name: string;
}

interface ChatMessage {
    id: number;
    team_id: number;
    user_id: number;
    message: string;
    created_at: string;
    sender_name: string;
}

function TeamChat() {
    const navigate = useNavigate();

    const userId = Number(localStorage.getItem("userId"));

    const [teams, setTeams] = useState<Team[]>([]);
    const [selectedTeam, setSelectedTeam] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    // LOAD TEAMS
    useEffect(() => {
        fetch(`${API}/teams`)
            .then(response => {
                if (!response.ok) {
                    throw new Error("Failed to load teams");
                }
                return response.json();
            })
            .then(data => {
                const teamList = Array.isArray(data)
                    ? data
                    : data.teams || [];

                setTeams(teamList);
            })
            .catch(() => {
                setError("Unable to load teams");
            });
    }, []);

    // LOAD CHAT MESSAGES
    useEffect(() => {
        if (!selectedTeam) {
            setMessages([]);
            return;
        }

        let active = true;

        const loadMessages = async () => {
            try {
                const response = await fetch(
                    `${API}/chat/messages/${selectedTeam}`
                );

                if (!response.ok) {
                    throw new Error("Failed to load messages");
                }

                const data = await response.json();

                if (active) {
                    setMessages(data.messages || []);
                    setError("");
                }
            } catch {
                if (active) {
                    setError("Unable to load chat messages");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        setLoading(true);
        loadMessages();

        const interval = setInterval(loadMessages, 5000);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [selectedTeam]);

    // SEND MESSAGE
    const handleSendMessage = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!message.trim() || !selectedTeam || !userId) {
            return;
        }

        setSending(true);
        setError("");

        try {
            const response = await fetch(`${API}/chat/messages`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    team_id: Number(selectedTeam),
                    user_id: userId,
                    message: message.trim()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to send message");
            }

            setMessage("");

            const messagesResponse = await fetch(
                `${API}/chat/messages/${selectedTeam}`
            );

            const messagesData = await messagesResponse.json();

            setMessages(messagesData.messages || []);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to send message"
            );
        } finally {
            setSending(false);
        }
    };

    // FORMAT MESSAGE TIME
    const formatTime = (date: string) => {
        return new Date(date).toLocaleString();
    };

    return (
        <div className="team-chat-container">

            <header className="team-chat-header">
                <div>
                    <h1>Team Chat</h1>
                    <p>Communicate with your team members</p>
                </div>

                <button onClick={() => navigate("/dashboard")}>
                    Back to Dashboard
                </button>
            </header>

            <section className="chat-team-selection">
                <label htmlFor="teamSelect">Select Team</label>

                <select
                    id="teamSelect"
                    value={selectedTeam}
                    onChange={e => setSelectedTeam(e.target.value)}
                >
                    <option value="">Choose a team</option>

                    {teams.map(team => (
                        <option key={team.id} value={team.id}>
                            {team.team_name}
                        </option>
                    ))}
                </select>
            </section>

            <section className="chat-box">

                <div className="chat-title">
                    <h2>
                        {selectedTeam
                            ? teams.find(
                                team => team.id === Number(selectedTeam)
                            )?.team_name
                            : "Team Discussion"}
                    </h2>

                    <span>
                        {selectedTeam
                            ? `${messages.length} messages`
                            : "Select a team to start chatting"}
                    </span>
                </div>

                <div className="chat-messages">

                    {!selectedTeam && (
                        <div className="chat-empty">
                            Select a team to view messages.
                        </div>
                    )}

                    {selectedTeam && loading && messages.length === 0 && (
                        <div className="chat-empty">
                            Loading messages...
                        </div>
                    )}

                    {selectedTeam &&
                        !loading &&
                        messages.length === 0 && (
                            <div className="chat-empty">
                                No messages yet. Start the conversation!
                            </div>
                        )}

                    {messages.map(msg => (
                        <div
                            key={msg.id}
                            className={`chat-message ${
                                msg.user_id === userId
                                    ? "own-message"
                                    : "other-message"
                            }`}
                        >
                            <div className="chat-message-info">
                                <strong>
                                    {msg.user_id === userId
                                        ? "You"
                                        : msg.sender_name}
                                </strong>

                                <small>
                                    {formatTime(msg.created_at)}
                                </small>
                            </div>

                            <p>{msg.message}</p>
                        </div>
                    ))}
                </div>

                {error && (
                    <p className="chat-error">{error}</p>
                )}

                <form
                    className="chat-input-form"
                    onSubmit={handleSendMessage}
                >
                    <input
                        type="text"
                        placeholder={
                            selectedTeam
                                ? "Type your message..."
                                : "Select a team first"
                        }
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        disabled={!selectedTeam || sending}
                    />

                    <button
                        type="submit"
                        disabled={
                            !selectedTeam ||
                            !message.trim() ||
                            sending
                        }
                    >
                        {sending ? "Sending..." : "Send"}
                    </button>
                </form>
            </section>
        </div>
    );
}

export default TeamChat;
