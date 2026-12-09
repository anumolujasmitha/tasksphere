
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import "../styles/Reports.css";

interface ReportStats {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
}

function Reports() {
    const navigate = useNavigate();

    const [stats, setStats] = useState<ReportStats>({
        totalProjects: 0,
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetch("http://localhost:5002/api/dashboard/stats")
            .then(response => {
                if (!response.ok) {
                    throw new Error("Failed to load report data");
                }
                return response.json();
            })
            .then(data => {
                setStats(data);
                setLoading(false);
            })
            .catch(() => {
                setError("Unable to load report data. Please try again.");
                setLoading(false);
            });
    }, []);

    const generatePDF = () => {
        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text("TaskSphere - Project Report", 14, 20);

        doc.setFontSize(11);
        doc.text(
            `Generated on: ${new Date().toLocaleDateString()}`,
            14,
            30
        );

        autoTable(doc, {
            startY: 40,
            head: [["Report Metric", "Total"]],
            body: [
                ["Total Projects", String(stats.totalProjects)],
                ["Total Tasks", String(stats.totalTasks)],
                ["Completed Tasks", String(stats.completedTasks)],
                ["Pending Tasks", String(stats.pendingTasks)]
            ],
            theme: "grid",
            headStyles: {
                fillColor: [41, 82, 145]
            }
        });

        const completionRate = stats.totalTasks > 0
            ? ((stats.completedTasks / stats.totalTasks) * 100).toFixed(1)
            : "0.0";

        doc.text(
            `Task Completion Rate: ${completionRate}%`,
            14,
            (doc as any).lastAutoTable.finalY + 15
        );

        doc.save("TaskSphere-Report.pdf");
    };

    const completionRate = stats.totalTasks > 0
        ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
        : 0;

    if (loading) {
        return <div className="reports-container">Loading reports...</div>;
    }

    return (
        <div className="reports-container">
            <div className="reports-header">
                <div>
                    <h1>Reports & Analytics</h1>
                    <p>View project and task performance reports.</p>
                </div>

                <div className="reports-actions">
                    <button onClick={() => navigate("/dashboard")}>
                        Dashboard
                    </button>

                    <button className="pdf-button" onClick={generatePDF}>
                        Export PDF
                    </button>
                </div>
            </div>

            {error && <p className="reports-error">{error}</p>}

            <div className="report-cards">
                <div className="report-card">
                    <h3>Total Projects</h3>
                    <p>{stats.totalProjects}</p>
                </div>

                <div className="report-card">
                    <h3>Total Tasks</h3>
                    <p>{stats.totalTasks}</p>
                </div>

                <div className="report-card">
                    <h3>Completed Tasks</h3>
                    <p>{stats.completedTasks}</p>
                </div>

                <div className="report-card">
                    <h3>Pending Tasks</h3>
                    <p>{stats.pendingTasks}</p>
                </div>
            </div>

            <div className="completion-section">
                <h2>Overall Task Completion</h2>

                <div className="completion-info">
                    <span>Progress</span>
                    <strong>{completionRate}%</strong>
                </div>

                <div className="completion-track">
                    <div
                        className="completion-fill"
                        style={{ width: `${completionRate}%` }}
                    />
                </div>
            </div>

            <div className="report-footer">
                <p>Generate and download your TaskSphere PDF report.</p>
                <button className="pdf-button" onClick={generatePDF}>
                    Download PDF Report
                </button>
            </div>
        </div>
    );
}

export default Reports;
