
import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TaskAttachments.css";

const API = "http://localhost:5002/api";

interface Task {
    id: number;
    title: string;
}

interface Attachment {
    id: number;
    task_id: number;
    user_id: number;
    file_name: string;
    uploaded_at: string;
}

function TaskAttachments() {
    const navigate = useNavigate();

    const userId = Number(localStorage.getItem("userId"));

    const [tasks, setTasks] = useState<Task[]>([]);
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [selectedTask, setSelectedTask] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // LOAD TASKS
    const fetchTasks = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API}/tasks`);

            if (!response.ok) {
                throw new Error("Failed to load tasks");
            }

            const data = await response.json();

            const taskList: Task[] = Array.isArray(data)
                ? data
                : Array.isArray(data.tasks)
                    ? data.tasks
                    : [];

            setTasks(taskList);

            if (taskList.length === 0) {
                setError("No tasks available. Please create a task first.");
            }
        } catch (err) {
            console.error(err);
            setError("Unable to load tasks.");
        } finally {
            setLoading(false);
        }
    };

    // LOAD ATTACHMENTS
    const fetchAttachments = async (taskId: string) => {
        if (!taskId) {
            setAttachments([]);
            return;
        }

        try {
            const response = await fetch(
                `${API}/tasks/${taskId}/attachments`
            );

            if (!response.ok) {
                throw new Error("Failed to load attachments");
            }

            const data = await response.json();

            setAttachments(data.attachments || []);
        } catch (err) {
            console.error(err);
            setError("Unable to load attachments.");
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    useEffect(() => {
        fetchAttachments(selectedTask);
    }, [selectedTask]);

    // FILE VALIDATION
    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] || null;

        setSelectedFile(file);
        setMessage("");
        setError("");

        if (!file) return;

        const allowedExtensions = [
            ".pdf",
            ".doc",
            ".docx",
            ".png",
            ".jpg",
            ".jpeg",
            ".txt"
        ];

        const extension = file.name
            .substring(file.name.lastIndexOf("."))
            .toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            setError("Only PDF, Word, image and TXT files are allowed.");
            setSelectedFile(null);
            event.target.value = "";
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setError("File size must not exceed 10 MB.");
            setSelectedFile(null);
            event.target.value = "";
        }
    };

    // UPLOAD FILE
    const handleUpload = async () => {
        if (!selectedTask) {
            setError("Please select a task.");
            return;
        }

        if (!selectedFile) {
            setError("Please choose a file.");
            return;
        }

        if (!userId) {
            setError("Please login again.");
            return;
        }

        try {
            setUploading(true);
            setMessage("");
            setError("");

            const formData = new FormData();

            formData.append("file", selectedFile);
            formData.append("user_id", String(userId));

            const response = await fetch(
                `${API}/tasks/${selectedTask}/attachments`,
                {
                    method: "POST",
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Upload failed");
            }

            setMessage("File uploaded successfully!");

            setSelectedFile(null);

            const fileInput = document.getElementById(
                "attachment-file"
            ) as HTMLInputElement | null;

            if (fileInput) {
                fileInput.value = "";
            }

            await fetchAttachments(selectedTask);

        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Upload failed"
            );
        } finally {
            setUploading(false);
        }
    };

    // DOWNLOAD FILE
    const handleDownload = (attachmentId: number) => {
        window.open(
            `${API}/attachments/${attachmentId}/download`,
            "_blank"
        );
    };

    // DATE FORMAT
    const formatDate = (date: string) => {
        return new Date(date).toLocaleString();
    };

    // FILE ICON
    const getFileIcon = (fileName: string) => {
        const extension = fileName
            .substring(fileName.lastIndexOf("."))
            .toLowerCase();

        if (extension === ".pdf") return "📕";

        if (extension === ".doc" || extension === ".docx") {
            return "📘";
        }

        if ([".png", ".jpg", ".jpeg"].includes(extension)) {
            return "🖼️";
        }

        if (extension === ".txt") return "📄";

        return "📁";
    };

    return (
        <div className="attachments-page">

            <div className="attachments-container">

                {/* HEADER */}
                <div className="attachments-header">
                    <h1>Task File Attachments</h1>

                    <button onClick={() => navigate("/dashboard")}>
                        Back to Dashboard
                    </button>
                </div>

                {/* UPLOAD SECTION */}
                <div className="attachment-upload-card">

                    <h2>Upload File</h2>

                    <label htmlFor="task-select">
                        Select Task
                    </label>

                    <select
                        id="task-select"
                        value={selectedTask}
                        onChange={(e) => {
                            setSelectedTask(e.target.value);
                            setMessage("");
                            setError("");
                        }}
                    >
                        <option value="">
                            -- Select Task --
                        </option>

                        {tasks.map((task) => (
                            <option
                                key={task.id}
                                value={String(task.id)}
                            >
                                {task.title}
                            </option>
                        ))}
                    </select>

                    {loading && <p>Loading tasks...</p>}

                    <label htmlFor="attachment-file">
                        Choose File
                    </label>

                    <input
                        id="attachment-file"
                        type="file"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt"
                        onChange={handleFileChange}
                    />

                    <p className="attachment-hint">
                        Allowed: PDF, DOC, DOCX, PNG, JPG, JPEG and TXT.
                        Maximum size: 10 MB.
                    </p>

                    {selectedFile && (
                        <p className="selected-file">
                            Selected: {selectedFile.name}
                        </p>
                    )}

                    <button
                        onClick={handleUpload}
                        disabled={uploading || loading}
                    >
                        {uploading ? "Uploading..." : "Upload File"}
                    </button>

                    {message && (
                        <p className="success-message">
                            {message}
                        </p>
                    )}

                    {error && (
                        <p className="error-message">
                            {error}
                        </p>
                    )}

                </div>

                {/* ATTACHMENT LIST */}
                <div className="attachment-list-card">

                    <h2>Uploaded Attachments</h2>

                    {!selectedTask ? (
                        <p>Select a task to view its attachments.</p>
                    ) : attachments.length === 0 ? (
                        <p>No attachments uploaded for this task.</p>
                    ) : (
                        <div className="attachment-list">

                            {attachments.map((attachment) => (
                                <div
                                    className="attachment-item"
                                    key={attachment.id}
                                >
                                    <div className="attachment-info">

                                        <span>
                                            {getFileIcon(attachment.file_name)}
                                        </span>

                                        <strong>
                                            {attachment.file_name}
                                        </strong>

                                        <p>
                                            Uploaded:{" "}
                                            {formatDate(attachment.uploaded_at)}
                                        </p>

                                    </div>

                                    <button
                                        onClick={() =>
                                            handleDownload(attachment.id)
                                        }
                                    >
                                        Download
                                    </button>

                                </div>
                            ))}

                        </div>
                    )}

                </div>

            </div>

        </div>
    );
}

export default TaskAttachments;
