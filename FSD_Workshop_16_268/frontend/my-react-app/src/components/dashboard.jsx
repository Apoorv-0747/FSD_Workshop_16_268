import React from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/login");
  };

  return (
    <div className="dashboard">

      <nav className="navbar">

        <h2>My Dashboard</h2>

        <button onClick={handleLogout}>
          Logout
        </button>

      </nav>

      <div className="dashboard-content">

        <h1>Welcome User! 👋</h1>

        <p className="subtitle">
          Welcome to your dashboard.
        </p>

        <div className="details-container">

          <div className="detail-card">
            <h3>👤 Profile</h3>
            <p>Name: User</p>
            <p>Email: user@example.com</p>
          </div>

          <div className="detail-card">
            <h3>📊 Account Details</h3>
            <p>Account Status: Active</p>
            <p>Member Since: 2026</p>
          </div>

          <div className="detail-card">
            <h3>🚀 Quick Info</h3>
            <p>You are successfully logged in.</p>
            <p>Have a great day!</p>
          </div>

        </div>

      </div>

    </div>
  );
};

export default Dashboard;