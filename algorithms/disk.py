def simulate_disk(data):
    algo = data.get('algorithm')
    head = int(data.get('head', 50))
    tracks = [int(t) for t in data.get('tracks', [])]
    total_tracks = int(data.get('total_tracks', 200))
    direction = data.get('direction', 'right') # 'left' or 'right'
    
    if algo == 'fcfs_disk':
        return simulate_fcfs(head, tracks)
    elif algo == 'sstf':
        return simulate_sstf(head, tracks)
    elif algo == 'scan':
        return simulate_scan(head, tracks, total_tracks, direction)
    elif algo == 'cscan':
        return simulate_cscan(head, tracks, total_tracks, direction)
    elif algo == 'look':
        return simulate_look(head, tracks, direction)
    elif algo == 'clook':
        return simulate_clook(head, tracks, direction)
    else:
        return {"error": "Algorithm not implemented"}

def format_disk_output(sequence, total_movement):
    return {
        "sequence": sequence,
        "total_movement": total_movement
    }

def simulate_fcfs(head, tracks):
    sequence = [head] + tracks
    total = 0
    for i in range(len(sequence) - 1):
        total += abs(sequence[i] - sequence[i+1])
    return format_disk_output(sequence, total)

def simulate_sstf(head, tracks):
    sequence = [head]
    total = 0
    curr = head
    remaining = tracks.copy()
    
    while remaining:
        closest = min(remaining, key=lambda x: abs(x - curr))
        total += abs(closest - curr)
        sequence.append(closest)
        curr = closest
        remaining.remove(closest)
        
    return format_disk_output(sequence, total)

def simulate_scan(head, tracks, total_tracks, direction):
    left = sorted([t for t in tracks if t < head])
    right = sorted([t for t in tracks if t >= head])
    
    sequence = [head]
    total = 0
    curr = head
    
    if direction == 'left':
        path = left[::-1] + [0] + right
    else:
        path = right + [total_tracks - 1] + left[::-1]
        
    for p in path:
        total += abs(p - curr)
        sequence.append(p)
        curr = p
        
    return format_disk_output(sequence, total)

def simulate_cscan(head, tracks, total_tracks, direction):
    left = sorted([t for t in tracks if t < head])
    right = sorted([t for t in tracks if t >= head])
    
    sequence = [head]
    total = 0
    curr = head
    
    if direction == 'right':
        path = right + [total_tracks - 1, 0] + left
    else:
        path = left[::-1] + [0, total_tracks - 1] + right[::-1]
        
    for p in path:
        total += abs(p - curr)
        sequence.append(p)
        curr = p
        
    return format_disk_output(sequence, total)

def simulate_look(head, tracks, direction):
    left = sorted([t for t in tracks if t < head])
    right = sorted([t for t in tracks if t >= head])
    
    sequence = [head]
    total = 0
    curr = head
    
    if direction == 'left':
        path = left[::-1] + right
    else:
        path = right + left[::-1]
        
    for p in path:
        total += abs(p - curr)
        sequence.append(p)
        curr = p
        
    return format_disk_output(sequence, total)

def simulate_clook(head, tracks, direction):
    left = sorted([t for t in tracks if t < head])
    right = sorted([t for t in tracks if t >= head])
    
    sequence = [head]
    total = 0
    curr = head
    
    if direction == 'right':
        path = right + left
    else:
        path = left[::-1] + right[::-1]
        
    for p in path:
        total += abs(p - curr)
        sequence.append(p)
        curr = p
        
    return format_disk_output(sequence, total)
