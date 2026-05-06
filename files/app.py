from flask import Flask, render_template, jsonify
import psutil
import time

app = Flask(__name__)

# Store previous network counters for calculating speed
prev_net = psutil.net_io_counters()
prev_time = time.time()

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/api/network')
def network_stats():
    global prev_net, prev_time

    current_net = psutil.net_io_counters()
    current_time = time.time()
    elapsed = current_time - prev_time

    # Calculate speeds in KB/s
    upload_speed   = (current_net.bytes_sent - prev_net.bytes_sent) / elapsed / 1024
    download_speed = (current_net.bytes_recv - prev_net.bytes_recv) / elapsed / 1024

    prev_net  = current_net
    prev_time = current_time

    return jsonify({
        'upload_speed':   round(upload_speed, 2),
        'download_speed': round(download_speed, 2),
        'total_sent':     round(current_net.bytes_sent / (1024 ** 2), 2),  # MB
        'total_received': round(current_net.bytes_recv / (1024 ** 2), 2),  # MB
        'timestamp': time.strftime('%H:%M:%S')
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
