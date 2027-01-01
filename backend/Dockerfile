# Use the official Python image from the Docker Hub
FROM python:3.12-slim

# Set environment variables to prevent Python from writing .pyc files and buffering stdout and stderr
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Set the working directory in the container
WORKDIR /app

# Copy the requirements file into the container
COPY requirements.txt .

# Install the dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the code into the container (see .dockerignore for what is left out)
COPY . .

# Don't run the app as root
RUN useradd --no-create-home --shell /usr/sbin/nologin app
USER app

# Expose the port that the app runs on
EXPOSE 5000

# Command to run the application. Without threads, everyone would wait while one person logs in.
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--threads", "8", "--timeout", "60", "--no-control-socket", "run:app"]
