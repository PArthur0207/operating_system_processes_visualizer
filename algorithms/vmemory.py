def simulate_vmemory(data):
    algo = data.get('algorithm')
    frames = int(data.get('frames', 3))
    reference_string = [int(p) for p in data.get('reference_string', [])]
    
    if algo == 'fifo':
        return simulate_fifo(frames, reference_string)
    elif algo == 'lru':
        return simulate_lru(frames, reference_string)
    elif algo == 'optimal':
        return simulate_optimal(frames, reference_string)
    elif algo == 'lru_approx':
        return simulate_lru_approx(frames, reference_string)
    elif algo == 'counting':
        return simulate_counting(frames, reference_string)
    else:
        return {"error": "Algorithm not implemented"}

def format_vmemory_output(steps, faults):
    return {
        "steps": steps, # [{page: 7, frames: [7, None, None], fault: true}, ...]
        "total_faults": faults
    }

def simulate_fifo(num_frames, ref_str):
    frames = []
    steps = []
    faults = 0
    
    for page in ref_str:
        fault = False
        if page not in frames:
            fault = True
            faults += 1
            if len(frames) < num_frames:
                frames.append(page)
            else:
                frames.pop(0)
                frames.append(page)
                
        # Padding None for empty frames visualization
        display_frames = frames.copy()
        while len(display_frames) < num_frames:
            display_frames.append(None)
            
        steps.append({
            "page": page,
            "frames": display_frames,
            "fault": fault
        })
        
    return format_vmemory_output(steps, faults)

def simulate_lru(num_frames, ref_str):
    frames = []
    steps = []
    faults = 0
    
    for page in ref_str:
        fault = False
        if page not in frames:
            fault = True
            faults += 1
            if len(frames) < num_frames:
                frames.append(page)
            else:
                frames.pop(0)
                frames.append(page)
        else:
            frames.remove(page)
            frames.append(page)
            
        display_frames = frames.copy()
        while len(display_frames) < num_frames:
            display_frames.append(None)
            
        steps.append({
            "page": page,
            "frames": display_frames,
            "fault": fault
        })
        
    return format_vmemory_output(steps, faults)

def simulate_optimal(num_frames, ref_str):
    frames = []
    steps = []
    faults = 0
    
    for i, page in enumerate(ref_str):
        fault = False
        if page not in frames:
            fault = True
            faults += 1
            if len(frames) < num_frames:
                frames.append(page)
            else:
                # Find the frame that will not be used for the longest period of time
                future_uses = []
                for f in frames:
                    try:
                        idx = ref_str[i+1:].index(f)
                    except ValueError:
                        idx = float('inf')
                    future_uses.append(idx)
                    
                victim_idx = future_uses.index(max(future_uses))
                frames[victim_idx] = page
                
        display_frames = frames.copy()
        while len(display_frames) < num_frames:
            display_frames.append(None)
            
        steps.append({
            "page": page,
            "frames": display_frames,
            "fault": fault
        })
        
    return format_vmemory_output(steps, faults)

def simulate_lru_approx(num_frames, ref_str):
    # Second chance algorithm
    frames = []
    reference_bits = []
    pointer = 0
    steps = []
    faults = 0
    
    for page in ref_str:
        fault = False
        if page not in frames:
            fault = True
            faults += 1
            if len(frames) < num_frames:
                frames.append(page)
                reference_bits.append(0)
                pointer = (pointer + 1) % num_frames
            else:
                while True:
                    if reference_bits[pointer] == 0:
                        frames[pointer] = page
                        reference_bits[pointer] = 0
                        pointer = (pointer + 1) % num_frames
                        break
                    else:
                        reference_bits[pointer] = 0
                        pointer = (pointer + 1) % num_frames
        else:
            idx = frames.index(page)
            reference_bits[idx] = 1
            
        display_frames = frames.copy()
        while len(display_frames) < num_frames:
            display_frames.append(None)
            
        steps.append({
            "page": page,
            "frames": display_frames,
            "fault": fault
        })
        
    return format_vmemory_output(steps, faults)

def simulate_counting(num_frames, ref_str):
    # Implementing LFU
    frames = []
    counts = {}
    steps = []
    faults = 0
    
    for page in ref_str:
        fault = False
        if page not in counts:
            counts[page] = 0
        counts[page] += 1
        
        if page not in frames:
            fault = True
            faults += 1
            if len(frames) < num_frames:
                frames.append(page)
            else:
                # Find min count
                frame_counts = [counts[f] for f in frames]
                min_count = min(frame_counts)
                
                # If tie, FIFO
                for f in frames:
                    if counts[f] == min_count:
                        idx = frames.index(f)
                        frames[idx] = page
                        break
                        
        display_frames = frames.copy()
        while len(display_frames) < num_frames:
            display_frames.append(None)
            
        steps.append({
            "page": page,
            "frames": display_frames,
            "fault": fault
        })
        
    return format_vmemory_output(steps, faults)
