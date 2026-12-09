
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TaskCalendar.css";

const API = "http://localhost:5002/api";

interface Task {
    id: number;
    title: string;
    description: string | null;
    due_date: string | null;
    status: string;
    priority: string;
    project_name: string | null;
    assigned_employee: string | null;
}

function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseDate(value: string): Date {
    const datePart = value.substring(0, 10);
    const [year, month, day] = datePart.split("-").map(Number);

    return new Date(year, month - 1, day);
}

function TaskCalendar() {
    const navigate = useNavigate();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));

    const today = formatDate(new Date());

    // FETCH TASKS
    async function fetchTasks() {
        try {
            setLoading(true);

            const response = await fetch(`${API}/tasks`);

            if (!response.ok) {
                throw new Error("Failed to fetch tasks");
            }

            const data = await response.json();
            setTasks(Array.isArray(data) ? data : []);
            setError("");

        } catch (err) {
            console.error("Calendar error:", err);
            setError("Unable to load tasks. Please check the backend.");

        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchTasks();
    }, []);

    // MONTH DETAILS
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const monthName = currentMonth.toLocaleString("en-US", {
        month: "long",
        year: "numeric"
    });

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // MONDAY-FIRST CALENDAR
    const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;

    const calendarDays = useMemo(() => {
        const days: (number | null)[] = [];

        for (let i = 0; i < firstDay; i++) {
            days.push(null);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            days.push(day);
        }

        while (days.length % 7 !== 0) {
            days.push(null);
        }

        return days;
    }, [firstDay, daysInMonth]);

    // TASKS FOR EACH DATE
    function getTasksForDate(date: string) {
        return tasks.filter(task => {
            if (!task.due_date) return false;

            return formatDate(parseDate(task.due_date)) === date;
        });
    }

    // SELECTED DATE TASKS
    const selectedTasks = getTasksForDate(selectedDate);

    // TASK COUNTS
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
        task => task.status === "DONE"
    ).length;

    const pendingTasks = tasks.filter(
        task => task.status !== "DONE"
    ).length;

    const overdueTasks = tasks.filter(task => {
        if (!task.due_date || task.status === "DONE") return false;

        return formatDate(parseDate(task.due_date)) < today;
    }).length;

    const tasksWithoutDeadline = tasks.filter(
        task => !task.due_date
    ).length;

    // MONTH NAVIGATION
    function changeMonth(direction: number) {
        setCurrentMonth(
            new Date(year, month + direction, 1)
        );
    }

    function goToToday() {
        const now = new Date();

        setCurrentMonth(now);
        setSelectedDate(formatDate(now));
    }

    // STATUS CLASS
    function getStatusClass(status: string) {
        switch (status) {
            case "DONE":
                return "calendar-task-completed";

            case "IN_PROGRESS":
                return "calendar-task-progress";

            default:
                return "calendar-task-pending";
        }
    }

    // TASK CARD STATUS
    function getStatusLabel(status: string) {
        switch (status) {
            case "DONE":
                return "Completed";

            case "IN_PROGRESS":
                return "In Progress";

            default:
                return "To Do";
        }
    }

    return (
        <div className="task-calendar-container">

            {/* HEADER */}
            <header className="calendar-header">

                <div>
                    <h1>Task Deadline Calendar</h1>
                    <p>Track your tasks and upcoming deadlines</p>
                </div>

                <div className="calendar-header-actions">
                    <button onClick={() => navigate("/dashboard")}>
                        Back to Dashboard
                    </button>

                    <button onClick={fetchTasks}>
                        Refresh
                    </button>
                </div>

            </header>

            {/* SUMMARY */}
            <section className="calendar-summary">

                <div className="calendar-summary-card">
                    <h3>Total Tasks</h3>
                    <p>{totalTasks}</p>
                </div>

                <div className="calendar-summary-card">
                    <h3>Completed</h3>
                    <p>{completedTasks}</p>
                </div>

                <div className="calendar-summary-card">
                    <h3>Pending</h3>
                    <p>{pendingTasks}</p>
                </div>

                <div className="calendar-summary-card overdue-summary">
                    <h3>Overdue</h3>
                    <p>{overdueTasks}</p>
                </div>

            </section>

            {loading && (
                <p className="calendar-message">Loading calendar...</p>
            )}

            {error && (
                <p className="calendar-error">{error}</p>
            )}

            {!loading && !error && (
                <div className="calendar-main">

                    {/* CALENDAR */}
                    <section className="calendar-section">

                        <div className="calendar-month-header">

                            <button onClick={() => changeMonth(-1)}>
                                &#8592;
                            </button>

                            <h2>{monthName}</h2>

                            <button onClick={() => changeMonth(1)}>
                                &#8594;
                            </button>

                            <button
                                className="calendar-today-btn"
                                onClick={goToToday}
                            >
                                Today
                            </button>

                        </div>

                        {/* LEGEND */}
                        <div className="calendar-legend">
                            <span>
                                <i className="legend-dot pending-dot"></i>
                                To Do
                            </span>

                            <span>
                                <i className="legend-dot progress-dot"></i>
                                In Progress
                            </span>

                            <span>
                                <i className="legend-dot completed-dot"></i>
                                Completed
                            </span>

                            <span>
                                <i className="legend-dot overdue-dot"></i>
                                Overdue
                            </span>
                        </div>

                        {/* WEEK DAYS */}
                        <div className="calendar-grid">

                            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => (
                                <div
                                    className="calendar-weekday"
                                    key={day}
                                >
                                    {day}
                                </div>
                            ))}

                            {/* CALENDAR DATES */}
                            {calendarDays.map((day, index) => {

                                if (day === null) {
                                    return (
                                        <div
                                            className="calendar-day empty-day"
                                            key={`empty-${index}`}
                                        />
                                    );
                                }

                                const date = formatDate(
                                    new Date(year, month, day)
                                );

                                const dayTasks = getTasksForDate(date);

                                const isToday = date === today;
                                const isSelected = date === selectedDate;

                                return (
                                    <button
                                        className={`calendar-day ${isToday ? "today-day" : ""} ${isSelected ? "selected-day" : ""}`}
                                        key={date}
                                        onClick={() => setSelectedDate(date)}
                                    >

                                        <span className="calendar-date-number">
                                            {day}
                                        </span>

                                        <div className="calendar-day-tasks">

                                            {dayTasks.slice(0, 3).map(task => {

                                                const isOverdue =
                                                    task.status !== "DONE" &&
                                                    date < today;

                                                return (
                                                    <span
                                                        key={task.id}
                                                        className={`calendar-task-dot ${isOverdue ? "calendar-task-overdue" : getStatusClass(task.status)}`}
                                                        title={`${task.title} - ${getStatusLabel(task.status)}`}
                                                    >
                                                        {task.title}
                                                    </span>
                                                );
                                            })}

                                            {dayTasks.length > 3 && (
                                                <span className="more-tasks">
                                                    +{dayTasks.length - 3} more
                                                </span>
                                            )}

                                        </div>

                                    </button>
                                );
                            })}

                        </div>

                    </section>

                    {/* SELECTED DATE TASKS */}
                    <section className="selected-date-section">

                        <h2>
                            Tasks on{" "}
                            {parseDate(selectedDate).toLocaleDateString(
                                "en-US",
                                {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric"
                                }
                            )}
                        </h2>

                        <p className="selected-task-count">
                            {selectedTasks.length} task(s) scheduled
                        </p>

                        {selectedTasks.length === 0 ? (
                            <div className="calendar-empty">
                                <p>No tasks scheduled for this date.</p>
                            </div>
                        ) : (
                            <div className="selected-task-list">

                                {selectedTasks.map(task => {

                                    const isOverdue =
                                        task.status !== "DONE" &&
                                        selectedDate < today;

                                    return (
                                        <div
                                            className="selected-task-card"
                                            key={task.id}
                                        >

                                            <div className="selected-task-title">
                                                <h3>{task.title}</h3>

                                                <span
                                                    className={`task-status-badge ${isOverdue ? "overdue-badge" : getStatusClass(task.status)}`}
                                                >
                                                    {isOverdue
                                                        ? "Overdue"
                                                        : getStatusLabel(task.status)}
                                                </span>
                                            </div>

                                            <p>
                                                <strong>Project:</strong>{" "}
                                                {task.project_name || "Not available"}
                                            </p>

                                            <p>
                                                <strong>Assigned to:</strong>{" "}
                                                {task.assigned_employee || "Not assigned"}
                                            </p>

                                            <p>
                                                <strong>Priority:</strong>{" "}
                                                {task.priority}
                                            </p>

                                            {task.description && (
                                                <p>
                                                    <strong>Description:</strong>{" "}
                                                    {task.description}
                                                </p>
                                            )}

                                        </div>
                                    );
                                })}

                            </div>
                        )}

                    </section>

                </div>
            )}

            {/* TASKS WITHOUT DEADLINE */}
            {!loading && !error && tasksWithoutDeadline > 0 && (
                <div className="calendar-no-deadline">
                    <h3>Tasks Without Deadlines</h3>
                    <p>
                        {tasksWithoutDeadline} task(s) do not have a due date.
                    </p>
                </div>
            )}

        </div>
    );
}

export default TaskCalendar;
