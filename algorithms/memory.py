def simulate_memory(data):
    algo = data.get('algorithm')
    blocks = [int(b) for b in data.get('blocks', [])]
    processes = [int(p) for p in data.get('processes', [])]
    
    if algo == 'first_fit':
        return simulate_first_fit(blocks.copy(), processes)
    elif algo == 'best_fit' or algo == 'best_available_fit':
        return simulate_best_fit(blocks.copy(), processes)
    elif algo == 'worst_fit':
        return simulate_worst_fit(blocks.copy(), processes)
    elif algo == 'next_fit':
        return simulate_next_fit(blocks.copy(), processes)
    else:
        return {"error": "Algorithm not implemented"}

def format_memory_output(allocation, initial_blocks, final_blocks):
    return {
        "initial_blocks": initial_blocks,
        "final_blocks": final_blocks,
        "allocation": allocation # list of dicts: {process_idx: int, process_size: int, block_idx: int, allocated: bool}
    }

def simulate_first_fit(blocks, processes):
    allocation = []
    initial_blocks = blocks.copy()
    
    for p_idx, p_size in enumerate(processes):
        allocated = False
        for b_idx, b_size in enumerate(blocks):
            if b_size >= p_size:
                allocation.append({
                    "process_idx": p_idx + 1,
                    "process_size": p_size,
                    "block_idx": b_idx,
                    "allocated": True
                })
                blocks[b_idx] -= p_size
                allocated = True
                break
        
        if not allocated:
            allocation.append({
                "process_idx": p_idx + 1,
                "process_size": p_size,
                "block_idx": -1,
                "allocated": False
            })
            
    return format_memory_output(allocation, initial_blocks, blocks)

def simulate_best_fit(blocks, processes):
    allocation = []
    initial_blocks = blocks.copy()
    
    for p_idx, p_size in enumerate(processes):
        best_idx = -1
        for b_idx, b_size in enumerate(blocks):
            if b_size >= p_size:
                if best_idx == -1 or b_size < blocks[best_idx]:
                    best_idx = b_idx
                    
        if best_idx != -1:
            allocation.append({
                "process_idx": p_idx + 1,
                "process_size": p_size,
                "block_idx": best_idx,
                "allocated": True
            })
            blocks[best_idx] -= p_size
        else:
            allocation.append({
                "process_idx": p_idx + 1,
                "process_size": p_size,
                "block_idx": -1,
                "allocated": False
            })
            
    return format_memory_output(allocation, initial_blocks, blocks)

def simulate_worst_fit(blocks, processes):
    allocation = []
    initial_blocks = blocks.copy()
    
    for p_idx, p_size in enumerate(processes):
        worst_idx = -1
        for b_idx, b_size in enumerate(blocks):
            if b_size >= p_size:
                if worst_idx == -1 or b_size > blocks[worst_idx]:
                    worst_idx = b_idx
                    
        if worst_idx != -1:
            allocation.append({
                "process_idx": p_idx + 1,
                "process_size": p_size,
                "block_idx": worst_idx,
                "allocated": True
            })
            blocks[worst_idx] -= p_size
        else:
            allocation.append({
                "process_idx": p_idx + 1,
                "process_size": p_size,
                "block_idx": -1,
                "allocated": False
            })
            
    return format_memory_output(allocation, initial_blocks, blocks)

def simulate_next_fit(blocks, processes):
    allocation = []
    initial_blocks = blocks.copy()
    last_idx = 0
    n = len(blocks)
    
    for p_idx, p_size in enumerate(processes):
        allocated = False
        # loop at most n times
        for i in range(n):
            idx = (last_idx + i) % n
            if blocks[idx] >= p_size:
                allocation.append({
                    "process_idx": p_idx + 1,
                    "process_size": p_size,
                    "block_idx": idx,
                    "allocated": True
                })
                blocks[idx] -= p_size
                last_idx = idx
                allocated = True
                break
                
        if not allocated:
            allocation.append({
                "process_idx": p_idx + 1,
                "process_size": p_size,
                "block_idx": -1,
                "allocated": False
            })
            
    return format_memory_output(allocation, initial_blocks, blocks)
