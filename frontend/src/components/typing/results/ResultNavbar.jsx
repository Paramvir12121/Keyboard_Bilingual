import React from 'react';
import Button from 'react-bootstrap/Button';
import ROUTES from '../../../Routes';
import { Link, useNavigate } from 'react-router-dom';

const ResultNavbar = ({ lesson, pathFor, onRetake }) => {
  const navigate = useNavigate();

  return (
    <nav className="result-navbar" aria-label="Lessons">
      <Button onClick={() => navigate(pathFor(lesson.previous_id))} disabled={!lesson.previous_id}>
        Previous Lesson
      </Button>

      <Link to={ROUTES.DASHBOARD} className="btn btn-secondary">
        Back to Dashboard
      </Link>

      <Button onClick={onRetake}>
        Retake Lesson
      </Button>

      <Button onClick={() => navigate(pathFor(lesson.next_id))} disabled={!lesson.next_id}>
        Next Lesson
      </Button>
    </nav>
  );
};

export default ResultNavbar;
