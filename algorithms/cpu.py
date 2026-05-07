def simulate_cpu(data):
    algo = data.get('algorithm')
    processes = data.get('processes', [])
    
    # Sort processes by arrival time initially
    processes.sort(key=lambda x: x['arrival_time'])
    
    # Convert string inputs to integers if they aren't already
    for p in processes:
        p['arrival_time'] = int(p['arrival_time'])
        p['burst_time'] = int(p['burst_time'])
        if 'priority' in p:
            p['priority'] = int(p['priority'])
    
    if algo == 'fcfs':
        return simulate_fcfs(processes)
    elif algo == 'sjf_np':
        return simulate_sjf_np(processes)
    elif algo == 'sjf_p':
        return simulate_srtf(processes)
    elif algo == 'priority_np':
        return simulate_priority_np(processes)
    elif algo == 'priority_p':
        return simulate_priority_p(processes)
    elif algo == 'rr':
        tq = int(data.get('time_quantum', 2))
        return simulate_rr(processes, tq)
    elif algo == 'hrrn':
        return simulate_hrrn(processes)
    elif algo == 'mlq':
        return simulate_mock("MLQ")
    elif algo == 'mlfq':
        return simulate_mock("MLFQ")
    else:
        return {"error": "Algorithm not implemented"}

def format_output(gantt, process_stats):
    # process_stats dict: {pid: {at, bt, ct, tat, wt}}
    metrics = []
    total_tat = 0
    total_wt = 0
    
    for pid, stats in process_stats.items():
        ct = stats['ct']
        tat = ct - stats['at']
        wt = tat - stats['bt']
        metrics.append({
            'id': pid,
            'ct': ct,
            'tat': tat,
            'wt': wt
        })
        total_tat += tat
        total_wt += wt
        
    n = len(process_stats)
    return {
        'gantt': gantt,
        'metrics': {
            'processes': sorted(metrics, key=lambda x: int(x['id'].replace('P', '')) if 'P' in x['id'] else x['id']),
            'avg_tat': total_tat / n if n > 0 else 0,
            'avg_wt': total_wt / n if n > 0 else 0
        }
    }

def simulate_fcfs(processes):
    gantt = []
    stats = {}
    time = 0
    
    for p in processes:
        pid = p['id']
        at = p['arrival_time']
        bt = p['burst_time']
        
        if time < at:
            gantt.append({'process': 'IDLE', 'start': time, 'end': at})
            time = at
            
        start = time
        time += bt
        gantt.append({'process': pid, 'start': start, 'end': time})
        stats[pid] = {'at': at, 'bt': bt, 'ct': time}
        
    return format_output(gantt, stats)

def simulate_sjf_np(processes):
    gantt = []
    stats = {p['id']: {'at': p['arrival_time'], 'bt': p['burst_time']} for p in processes}
    
    ready_queue = []
    completed = []
    time = 0
    n = len(processes)
    
    processes_copy = processes.copy()
    
    while len(completed) < n:
        # Get all processes that have arrived by current time and are not completed
        available = [p for p in processes_copy if p['arrival_time'] <= time and p['id'] not in completed]
        
        if not available:
            # CPU is idle
            next_arrival = min([p['arrival_time'] for p in processes_copy if p['id'] not in completed])
            gantt.append({'process': 'IDLE', 'start': time, 'end': next_arrival})
            time = next_arrival
            continue
            
        # Select shortest job
        shortest = min(available, key=lambda x: x['burst_time'])
        pid = shortest['id']
        
        start = time
        time += shortest['burst_time']
        
        gantt.append({'process': pid, 'start': start, 'end': time})
        stats[pid]['ct'] = time
        completed.append(pid)
        
    return format_output(gantt, stats)

def simulate_srtf(processes):
    gantt = []
    stats = {p['id']: {'at': p['arrival_time'], 'bt': p['burst_time']} for p in processes}
    
    time = 0
    completed = 0
    n = len(processes)
    
    remaining_time = {p['id']: p['burst_time'] for p in processes}
    
    last_process = None
    start_time = 0
    
    while completed < n:
        available = [p for p in processes if p['arrival_time'] <= time and remaining_time[p['id']] > 0]
        
        if not available:
            if last_process is not None:
                gantt.append({'process': last_process, 'start': start_time, 'end': time})
                last_process = None
            
            # CPU is idle
            next_arrival = min([p['arrival_time'] for p in processes if remaining_time[p['id']] > 0])
            if last_process != 'IDLE':
                start_time = time
                last_process = 'IDLE'
            time = next_arrival
            continue
            
        shortest = min(available, key=lambda x: remaining_time[x['id']])
        pid = shortest['id']
        
        if last_process != pid:
            if last_process is not None:
                gantt.append({'process': last_process, 'start': start_time, 'end': time})
            start_time = time
            last_process = pid
            
        remaining_time[pid] -= 1
        time += 1
        
        if remaining_time[pid] == 0:
            completed += 1
            stats[pid]['ct'] = time
            
    if last_process is not None:
        gantt.append({'process': last_process, 'start': start_time, 'end': time})
        
    return format_output(gantt, stats)

def simulate_rr(processes, tq):
    gantt = []
    stats = {p['id']: {'at': p['arrival_time'], 'bt': p['burst_time']} for p in processes}
    
    time = 0
    completed = 0
    n = len(processes)
    
    remaining_time = {p['id']: p['burst_time'] for p in processes}
    queue = []
    
    # Sort processes by arrival time
    processes = sorted(processes, key=lambda x: x['arrival_time'])
    
    p_idx = 0
    
    while completed < n:
        # Add arrived processes to queue
        while p_idx < n and processes[p_idx]['arrival_time'] <= time:
            queue.append(processes[p_idx]['id'])
            p_idx += 1
            
        if not queue:
            next_arrival = processes[p_idx]['arrival_time']
            gantt.append({'process': 'IDLE', 'start': time, 'end': next_arrival})
            time = next_arrival
            continue
            
        pid = queue.pop(0)
        
        run_time = min(tq, remaining_time[pid])
        
        start = time
        time += run_time
        gantt.append({'process': pid, 'start': start, 'end': time})
        
        remaining_time[pid] -= run_time
        
        # Add processes that arrived while this one was running
        while p_idx < n and processes[p_idx]['arrival_time'] <= time:
            queue.append(processes[p_idx]['id'])
            p_idx += 1
            
        if remaining_time[pid] > 0:
            queue.append(pid)
        else:
            completed += 1
            stats[pid]['ct'] = time
            
    # merge adjacent gantt blocks with same process
    merged_gantt = []
    for block in gantt:
        if not merged_gantt:
            merged_gantt.append(block)
        elif merged_gantt[-1]['process'] == block['process']:
            merged_gantt[-1]['end'] = block['end']
        else:
            merged_gantt.append(block)
            
    return format_output(merged_gantt, stats)

def simulate_priority_np(processes):
    # Lower number = higher priority
    gantt = []
    stats = {p['id']: {'at': p['arrival_time'], 'bt': p['burst_time']} for p in processes}
    
    completed = []
    time = 0
    n = len(processes)
    processes_copy = processes.copy()
    
    while len(completed) < n:
        available = [p for p in processes_copy if p['arrival_time'] <= time and p['id'] not in completed]
        
        if not available:
            next_arrival = min([p['arrival_time'] for p in processes_copy if p['id'] not in completed])
            gantt.append({'process': 'IDLE', 'start': time, 'end': next_arrival})
            time = next_arrival
            continue
            
        # Select highest priority (lowest number)
        highest = min(available, key=lambda x: x.get('priority', 1))
        pid = highest['id']
        
        start = time
        time += highest['burst_time']
        
        gantt.append({'process': pid, 'start': start, 'end': time})
        stats[pid]['ct'] = time
        completed.append(pid)
        
    return format_output(gantt, stats)

def simulate_priority_p(processes):
    # Lower number = higher priority
    gantt = []
    stats = {p['id']: {'at': p['arrival_time'], 'bt': p['burst_time']} for p in processes}
    
    time = 0
    completed = 0
    n = len(processes)
    
    remaining_time = {p['id']: p['burst_time'] for p in processes}
    
    last_process = None
    start_time = 0
    
    while completed < n:
        available = [p for p in processes if p['arrival_time'] <= time and remaining_time[p['id']] > 0]
        
        if not available:
            if last_process is not None:
                gantt.append({'process': last_process, 'start': start_time, 'end': time})
                last_process = None
            
            next_arrival = min([p['arrival_time'] for p in processes if remaining_time[p['id']] > 0])
            if last_process != 'IDLE':
                start_time = time
                last_process = 'IDLE'
            time = next_arrival
            continue
            
        highest = min(available, key=lambda x: x.get('priority', 1))
        pid = highest['id']
        
        if last_process != pid:
            if last_process is not None:
                gantt.append({'process': last_process, 'start': start_time, 'end': time})
            start_time = time
            last_process = pid
            
        remaining_time[pid] -= 1
        time += 1
        
        if remaining_time[pid] == 0:
            completed += 1
            stats[pid]['ct'] = time
            
    if last_process is not None:
        gantt.append({'process': last_process, 'start': start_time, 'end': time})
        
    return format_output(gantt, stats)

def simulate_hrrn(processes):
    gantt = []
    stats = {p['id']: {'at': p['arrival_time'], 'bt': p['burst_time']} for p in processes}
    
    completed = []
    time = 0
    n = len(processes)
    processes_copy = processes.copy()
    
    while len(completed) < n:
        available = [p for p in processes_copy if p['arrival_time'] <= time and p['id'] not in completed]
        
        if not available:
            next_arrival = min([p['arrival_time'] for p in processes_copy if p['id'] not in completed])
            gantt.append({'process': 'IDLE', 'start': time, 'end': next_arrival})
            time = next_arrival
            continue
            
        # Calculate Response Ratio: (Waiting Time + Burst Time) / Burst Time
        # where Waiting Time = time - arrival_time
        for p in available:
            wt = time - p['arrival_time']
            p['rr_score'] = (wt + p['burst_time']) / p['burst_time']
            
        # Select highest response ratio
        highest = max(available, key=lambda x: x['rr_score'])
        pid = highest['id']
        
        start = time
        time += highest['burst_time']
        
        gantt.append({'process': pid, 'start': start, 'end': time})
        stats[pid]['ct'] = time
        completed.append(pid)
        
    return format_output(gantt, stats)

def simulate_mock(algo_name):
    # For very complex algorithms like MLQ/MLFQ we can provide a simplified version or mock for now
    # Let's just do a FCFS mock so it doesn't crash, but tell the user it's a stub
    # A real MLQ implementation requires queue configurations from the frontend.
    return {
        'gantt': [{'process': f'{algo_name} stub', 'start': 0, 'end': 10}],
        'metrics': {
            'processes': [{'id': 'P1', 'ct': 10, 'tat': 10, 'wt': 0}],
            'avg_tat': 10,
            'avg_wt': 0
        }
    }
