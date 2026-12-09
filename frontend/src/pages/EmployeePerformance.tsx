
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/EmployeePerformance.css";

const API = "http://localhost:5002/api";

interface Employee {
    employee_id: number;
    employee_name: string;
    employee_email: string;
    total_tasks: number;
    completed_tasks: number;
    pending_tasks: number;
    todo_tasks: number;
    in_progress_tasks: number;
    overdue_tasks: number;
    completion_percentage: number;
}

function EmployeePerformance() {
    const navigate = useNavigate();

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("performance");

    useEffect(() => {
        fetchEmployeePerformance();
    }, []);

    const fetchEmployeePerformance = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API}/employee-performance`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to fetch employee performance"
                );
            }

            const employeeData = (data.employees || []).map(
                (employee: Employee) => ({
                    ...employee,
                    total_tasks: Number(employee.total_tasks),
                    completed_tasks: Number(employee.completed_tasks),
                    pending_tasks: Number(employee.pending_tasks),
                    todo_tasks: Number(employee.todo_tasks),
                    in_progress_tasks: Number(employee.in_progress_tasks),
                    overdue_tasks: Number(employee.overdue_tasks),
                    completion_percentage: Number(
                        employee.completion_percentage
                    )
                })
            );

            setEmployees(employeeData);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    const totalEmployees = employees.length;

    const totalTasks = employees.reduce(
        (sum, employee) => sum + employee.total_tasks,
        0
    );

    const completedTasks = employees.reduce(
        (sum, employee) => sum + employee.completed_tasks,
        0
    );

    const pendingTasks = employees.reduce(
        (sum, employee) => sum + employee.pending_tasks,
        0
    );

    const overdueTasks = employees.reduce(
        (sum, employee) => sum + employee.overdue_tasks,
        0
    );

    const overallPercentage =
        totalTasks === 0
            ? 0
            : Number(((completedTasks / totalTasks) * 100).toFixed(2));

    const filteredEmployees = employees
        .filter(employee =>
            employee.employee_name
                .toLowerCase()
                .includes(search.toLowerCase()) ||
            employee.employee_email
                .toLowerCase()
                .includes(search.toLowerCase())
        )
        .sort((a, b) => {
            if (sortBy === "performance") {
                return b.completion_percentage - a.completion_percentage;
            }

            if (sortBy === "tasks") {
                return b.total_tasks - a.total_tasks;
            }

            if (sortBy === "completed") {
                return b.completed_tasks - a.completed_tasks;
            }

            if (sortBy === "overdue") {
                return b.overdue_tasks - a.overdue_tasks;
            }

            return a.employee_name.localeCompare(b.employee_name);
        });

    if (loading) {
        return (
            <div className="employee-performance-page">
                <p className="loading-message">
                    Loading employee performance...
                </p>
            </div>
        );
    }

    return (
        <div className="employee-performance-page">

            <div className="employee-performance-header">
                <div>
                    <h1>Employee Performance Analytics</h1>
                    <p>
                        Track employee productivity and task completion.
                    </p>
                </div>

                <div className="employee-performance-actions">
                    <button onClick={() => navigate("/dashboard")}>
                        Back to Dashboard
                    </button>

                    <button onClick={fetchEmployeePerformance}>
                        Refresh
                    </button>
                </div>
            </div>

            {error && (
                <div className="employee-error">
                    {error}
                </div>
            )}

            <div className="employee-summary-grid">

                <div className="employee-summary-card">
                    <h3>Total Employees</h3>
                    <p>{totalEmployees}</p>
                </div>

                <div className="employee-summary-card">
                    <h3>Total Assigned Tasks</h3>
                    <p>{totalTasks}</p>
                </div>

                <div className="employee-summary-card">
                    <h3>Completed Tasks</h3>
                    <p>{completedTasks}</p>
                </div>

                <div className="employee-summary-card">
                    <h3>Pending Tasks</h3>
                    <p>{pendingTasks}</p>
                </div>

                <div className="employee-summary-card overdue-summary">
                    <h3>Overdue Tasks</h3>
                    <p>{overdueTasks}</p>
                </div>

            </div>

            <div className="employee-overall-card">
                <div className="employee-overall-heading">
                    <h2>Overall Employee Performance</h2>
                    <strong>{overallPercentage}%</strong>
                </div>

                <div className="employee-progress-track">
                    <div
                        className="employee-progress-fill"
                        style={{ width: `${overallPercentage}%` }}
                    />
                </div>

                <p>
                    {completedTasks} completed out of {totalTasks} assigned tasks
                </p>
            </div>

            <div className="employee-list-header">
                <h2>Employee Performance Details</h2>

                <div className="employee-filters">
                    <input
                        type="text"
                        placeholder="Search employee..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />

                    <select
                        value={sortBy}
                        onChange={e => setSortBy(e.target.value)}
                    >
                        <option value="performance">
                            Highest Performance
                        </option>
                        <option value="tasks">
                            Most Assigned Tasks
                        </option>
                        <option value="completed">
                            Most Completed Tasks
                        </option>
                        <option value="overdue">
                            Most Overdue Tasks
                        </option>
                        <option value="name">
                            Name A-Z
                        </option>
                    </select>
                </div>
            </div>

            {filteredEmployees.length === 0 ? (
                <div className="employee-empty">
                    <h3>No employees found</h3>
                    <p>
                        No employee records match your search.
                    </p>
                </div>
            ) : (
                <div className="employee-performance-grid">

                    {filteredEmployees.map(employee => (

                        <div
                            className="employee-performance-card"
                            key={employee.employee_id}
                        >

                            <div className="employee-card-heading">
                                <div className="employee-avatar">
                                    {employee.employee_name
                                        .charAt(0)
                                        .toUpperCase()}
                                </div>

                                <div>
                                    <h3>{employee.employee_name}</h3>
                                    <p>{employee.employee_email}</p>
                                </div>
                            </div>

                            <div className="employee-completion">
                                <div>
                                    <span>Completion Rate</span>
                                    <strong>
                                        {employee.completion_percentage}%
                                    </strong>
                                </div>

                                <div className="employee-progress-track">
                                    <div
                                        className="employee-progress-fill"
                                        style={{
                                            width: `${employee.completion_percentage}%`
                                        }}
                                    />
                                </div>
                            </div>

                            <div className="employee-task-stats">

                                <div>
                                    <span>Total Tasks</span>
                                    <strong>{employee.total_tasks}</strong>
                                </div>

                                <div>
                                    <span>Completed</span>
                                    <strong className="completed-text">
                                        {employee.completed_tasks}
                                    </strong>
                                </div>

                                <div>
                                    <span>Pending</span>
                                    <strong className="pending-text">
                                        {employee.pending_tasks}
                                    </strong>
                                </div>

                                <div>
                                    <span>To Do</span>
                                    <strong>{employee.todo_tasks}</strong>
                                </div>

                                <div>
                                    <span>In Progress</span>
                                    <strong>{employee.in_progress_tasks}</strong>
                                </div>

                                <div>
                                    <span>Overdue</span>
                                    <strong className="overdue-text">
                                        {employee.overdue_tasks}
                                    </strong>
                                </div>

                            </div>

                        </div>

                    ))}

                </div>
            )}

        </div>
    );
}

export default EmployeePerformance;
