from flask import Flask, render_template, request, jsonify
from algorithms.cpu import simulate_cpu
from algorithms.memory import simulate_memory
from algorithms.vmemory import simulate_vmemory
from algorithms.disk import simulate_disk

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/cpu', methods=['POST'])
def handle_cpu():
    data = request.json
    try:
        result = simulate_cpu(data)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/memory', methods=['POST'])
def handle_memory():
    data = request.json
    try:
        result = simulate_memory(data)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/vmemory', methods=['POST'])
def handle_vmemory():
    data = request.json
    try:
        result = simulate_vmemory(data)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/disk', methods=['POST'])
def handle_disk():
    data = request.json
    try:
        result = simulate_disk(data)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
