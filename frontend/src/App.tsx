
import { BrowserRouter, Routes, Route } from "react-router-dom";

import GlobalSearch from "./pages/GlobalSearch";
import RecycleBin from "./pages/RecycleBin";
import Reports from "./pages/Reports";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminActivityLogs from "./pages/AdminActivityLogs";
import TaskActivityLogs from "./pages/TaskActivityLogs";

import TeamManagement from "./pages/TeamManagement";
import TeamPerformance from "./pages/TeamPerformance";
import EmployeePerformance from "./pages/EmployeePerformance";

import TaskCalendar from "./pages/TaskCalendar";
import TeamChat from "./pages/TeamChat";
import TaskAttachments from "./pages/TaskAttachments";
import TaskDependencies from "./pages/TaskDependencies";
import KanbanBoard from "./pages/KanbanBoard";

import Tasks from "./pages/Tasks";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import ChangePassword from "./pages/ChangePassword";
import AdminUsers from "./pages/AdminUsers";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/dashboard" element={<Dashboard />} />

                <Route path="/projects" element={<Projects />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/change-password" element={<ChangePassword />} />

                {/* ADMIN */}
                <Route path="/admin-users" element={<AdminUsers />} />
                <Route path="/admin-analytics" element={<AdminAnalytics />} />
                <Route path="/admin-activity-logs" element={<AdminActivityLogs />} />
                <Route path="/task-activity-logs" element={<TaskActivityLogs />} />

                {/* TEAM MANAGEMENT */}
                <Route path="/team-management" element={<TeamManagement />} />
                <Route path="/team-performance" element={<TeamPerformance />} />
                <Route path="/employee-performance" element={<EmployeePerformance />} />

                {/* TASK FEATURES */}
                <Route path="/task-calendar" element={<TaskCalendar />} />
                <Route path="/task-attachments" element={<TaskAttachments />} />
                <Route path="/task-dependencies" element={<TaskDependencies />} />
                <Route path="/kanban-board" element={<KanbanBoard />} />

                {/* TEAM CHAT */}
                <Route path="/team-chat" element={<TeamChat />} />

                {/* GLOBAL SEARCH */}
                <Route path="/global-search" element={<GlobalSearch />} />

                {/* RECYCLE BIN */}
                <Route path="/recycle-bin" element={<RecycleBin />} />
                  <Route path="/reports" element={<Reports />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
