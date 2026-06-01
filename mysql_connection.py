import pymysql
import time



class MySqlConnection:
    def __init__(self, password, host, user, db_name):
        self.password = password
        self.host = host
        self.user = user
        self.db_name = db_name
        self.conn = None

    def init_db_connection(self):
        if self.conn is None:
            for retry in range(5):
                try:
                    time.sleep(2)
                    print("Try to connect to 'MySql'⏳...")
                    self.conn = pymysql.connect(password=self.password, host=self.host, user=self.user, database=self.db_name)
                    print("👍 Cnnected to 'MySql'!")
                    break
                except Exception as e:
                    print(f"👎 mysql-connection-attempt number {retry+1} failed: {e}")
                    if retry == 4:
                        raise
        return self.conn

    def init_tables(self):
        conn = self.init_db_connection()
        with conn.cursor() as cursor:
            cursor.execute()
            """CREATE TABLE  IF NOT EXISTS artists (
            id SERIAL PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT
        );"""

        """CREATE TABLE  IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            artist_id INTEGER REFERENCES artists(id),
            customer_name TEXT,
            event_date DATE,
            city TEXT,
            status TEXT
        );"""

        """CREATE TABLE  IF NOT EXISTS artist_unavailable_dates (
            id SERIAL PRIMARY KEY,
            artist_id INTEGER REFERENCES artists(id),
            blocked_date DATE,
            reason TEXT
        );"""