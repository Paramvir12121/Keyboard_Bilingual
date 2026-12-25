import os

from main import create_app
from config import DevConfig, TestConfig
from exts import db



config_used= TestConfig

app = create_app(config_used)



if __name__ == '__main__':
    port = int(config_used.PORT)
    with app.app_context():  # Create an application context if not in a request context
        db.create_all()

    # The debugger can run arbitrary code, so it is opt-in (DEBUG=True) and the
    # server only listens on this machine unless BIND_HOST says otherwise.
    app.run(debug=config_used.DEBUG, host=os.getenv('BIND_HOST', '127.0.0.1'), port=port)
