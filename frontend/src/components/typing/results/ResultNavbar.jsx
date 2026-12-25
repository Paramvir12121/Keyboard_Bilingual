import React from 'react';
import ROUTES from '../../../Routes';
import { Link, useNavigate } from 'react-router-dom';

const ResultNavbar = ({ lesson, pathFor, onRetake }) => {
  const navigate = useNavigate();

  return (
    <nav className="result-navbar">
      <button
        onClick={() => navigate(pathFor(lesson.previous_id))}
        className="nav-link"
        disabled={!lesson.previous_id}
      >
        Previous Lesson
      </button>

      <Link to={ROUTES.DASHBOARD} className="btn btn-outline-secondary">
        Back to Dashboard
      </Link>

      <button onClick={onRetake} className="nav-link">
        Retake Lesson
      </button>

      <button
        onClick={() => navigate(pathFor(lesson.next_id))}
        className="nav-link"
        disabled={!lesson.next_id}
      >
        Next Lesson
      </button>
    </nav>
  );
};

export default ResultNavbar;
