async function runSimulation() {
    const container = document.getElementById('animation-container');
    container.innerHTML = '<p style="text-align: center; color: var(--text-muted);">Simulating...</p>';
    
    // Collect Data
    let data = {};
    if (currentCategory === 'cpu') {
        const rows = document.querySelectorAll('.process-row');
        let processes = [];
        rows.forEach(row => {
            const p = {
                id: row.querySelector('.proc-id').value,
                arrival_time: parseInt(row.querySelector('.proc-at').value),
                burst_time: parseInt(row.querySelector('.proc-bt').value)
            };
            if (row.querySelector('.proc-prio')) {
                p.priority = parseInt(row.querySelector('.proc-prio').value);
            }
            processes.push(p);
        });
        
        data = {
            algorithm: currentAlgorithm,
            processes: processes
        };
        
        if (currentAlgorithm === 'rr') {
            data.time_quantum = parseInt(document.getElementById('time-quantum').value);
        }
    } else if (currentCategory === 'memory') {
        data = {
            algorithm: currentAlgorithm,
            blocks: document.getElementById('mem-blocks').value.split(',').map(s => s.trim()).filter(Boolean),
            processes: document.getElementById('mem-processes').value.split(',').map(s => s.trim()).filter(Boolean)
        };
    } else if (currentCategory === 'vmemory') {
        data = {
            algorithm: currentAlgorithm,
            frames: parseInt(document.getElementById('vm-frames').value),
            reference_string: document.getElementById('vm-ref').value.split(',').map(s => s.trim()).filter(Boolean)
        };
    } else if (currentCategory === 'disk') {
        data = {
            algorithm: currentAlgorithm,
            total_tracks: parseInt(document.getElementById('disk-total').value),
            head: parseInt(document.getElementById('disk-head').value),
            tracks: document.getElementById('disk-sequence').value.split(',').map(s => s.trim()).filter(Boolean)
        };
        const dirEl = document.getElementById('disk-direction');
        if (dirEl) data.direction = dirEl.value;
    }

    try {
        const response = await fetch('/api/' + currentCategory, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (currentCategory === 'cpu') {
            drawGanttChart(result.gantt);
            drawMetricsTable(result.metrics);
        } else if (currentCategory === 'memory') {
            drawMemoryAllocation(result);
        } else if (currentCategory === 'vmemory') {
            drawVirtualMemory(result);
        } else if (currentCategory === 'disk') {
            drawDiskScheduling(result);
        }
    } catch (e) {
        console.error(e);
        container.innerHTML = `<p style="color: #ef4444;">Error running simulation. Is backend ready for ${currentAlgorithm}?</p>`;
    }
}

function drawGanttChart(ganttData) {
    const container = document.getElementById('animation-container');
    container.innerHTML = '<h3 style="margin-bottom: 10px;">Gantt Chart</h3>';
    
    const ganttContainer = document.createElement('div');
    ganttContainer.className = 'gantt-container';
    
    const ganttRow = document.createElement('div');
    ganttRow.className = 'gantt-row';
    
    // Assign colors to processes
    const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];
    const processColors = {};
    let colorIdx = 0;
    
    // Calculate total time for width percentages
    const totalTime = ganttData.length > 0 ? ganttData[ganttData.length - 1].end : 0;
    
    ganttData.forEach((block, index) => {
        if (block.process !== 'IDLE' && !processColors[block.process]) {
            processColors[block.process] = colors[colorIdx % colors.length];
            colorIdx++;
        }
        
        const duration = block.end - block.start;
        const widthPercent = (duration / totalTime) * 100;
        
        const div = document.createElement('div');
        div.className = 'gantt-block';
        if (index === 0) div.classList.add('first-block');
        
        div.style.background = block.process === 'IDLE' ? 'repeating-linear-gradient(45deg, rgba(255,255,255,0.05), rgba(255,255,255,0.05) 10px, transparent 10px, transparent 20px)' : processColors[block.process];
        div.textContent = block.process;
        
        // Time labels
        if (index === 0) {
            const startLabel = document.createElement('span');
            startLabel.className = 'time-label-start';
            startLabel.textContent = block.start;
            div.appendChild(startLabel);
        }
        
        const endLabel = document.createElement('span');
        endLabel.className = 'time-label';
        endLabel.textContent = block.end;
        div.appendChild(endLabel);
        
        // Setup animation
        div.dataset.targetWidth = `${Math.max(widthPercent, 2)}%`; // Ensure min width for visibility
        div.style.width = '0%';
        div.style.opacity = '0';
        
        ganttRow.appendChild(div);
    });
    
    ganttContainer.appendChild(ganttRow);
    container.appendChild(ganttContainer);
    
    // Trigger animation sequentially
    animateGanttBlocks(ganttRow.children, 0);
}

function animateGanttBlocks(blocks, index) {
    if (index >= blocks.length) return;
    
    const block = blocks[index];
    block.style.width = block.dataset.targetWidth;
    block.style.opacity = '1';
    
    // Wait for css transition duration (0.5s)
    setTimeout(() => {
        animateGanttBlocks(blocks, index + 1);
    }, 500);
}

function drawMetricsTable(metrics) {
    if (!metrics) return;
    const container = document.getElementById('animation-container');
    
    let html = `
        <h3 style="margin-top: 2rem; margin-bottom: 10px;">Metrics Summary</h3>
        <table style="width: 100%; border-collapse: collapse; background: rgba(0,0,0,0.2); border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <tr style="background: rgba(255,255,255,0.1); text-align: left;">
                <th style="padding: 12px 15px;">Process</th>
                <th style="padding: 12px 15px;">Completion Time</th>
                <th style="padding: 12px 15px;">Turnaround Time</th>
                <th style="padding: 12px 15px;">Waiting Time</th>
            </tr>
    `;
    
    metrics.processes.forEach(p => {
        html += `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                <td style="padding: 12px 15px; font-weight: bold; color: var(--primary);">${p.id}</td>
                <td style="padding: 12px 15px;">${p.ct}</td>
                <td style="padding: 12px 15px;">${p.tat}</td>
                <td style="padding: 12px 15px;">${p.wt}</td>
            </tr>
        `;
    });
    
    html += `
        <tr style="background: rgba(59, 130, 246, 0.2); font-weight: bold; font-size: 1.1em;">
            <td style="padding: 15px;">Average</td>
            <td style="padding: 15px;">-</td>
            <td style="padding: 15px;">${metrics.avg_tat.toFixed(2)}</td>
            <td style="padding: 15px;">${metrics.avg_wt.toFixed(2)}</td>
        </tr>
        </table>
    `;
    
    const metricsDiv = document.createElement('div');
    metricsDiv.innerHTML = html;
    
    // Reveal quickly, do not wait for full animation
    metricsDiv.style.opacity = '0';
    metricsDiv.style.transform = 'translateY(10px)';
    metricsDiv.style.transition = 'all 0.5s ease';
    container.appendChild(metricsDiv);
    
    setTimeout(() => {
        metricsDiv.style.opacity = '1';
        metricsDiv.style.transform = 'translateY(0)';
    }, 500);
}

function drawMemoryAllocation(result) {
    const container = document.getElementById('animation-container');
    container.innerHTML = '<h3 style="margin-bottom: 10px;">Memory Allocation Steps</h3>';
    
    let html = '<div style="display: flex; flex-direction: column; gap: 10px;">';
    
    let totalUnallocated = 0;
    
    result.allocation.forEach(alloc => {
        const bg = alloc.allocated ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)';
        const border = alloc.allocated ? '#10b981' : '#ef4444';
        const msg = alloc.allocated ? `Allocated to Block ${alloc.block_idx} (Remaining in block: ${result.final_blocks[alloc.block_idx]})` : `Not Allocated`;
        
        if (!alloc.allocated) {
            totalUnallocated += alloc.process_size;
        }
        
        html += `
            <div style="background: ${bg}; border-left: 4px solid ${border}; padding: 10px; border-radius: 4px; opacity: 0; animation: fadeIn 0.5s forwards; animation-delay: ${alloc.process_idx * 0.2}s">
                <strong>Process ${alloc.process_idx}</strong> (Size: ${alloc.process_size}) &rarr; ${msg}
            </div>
        `;
    });
    
    html += '</div>';
    
    html += '<h3 style="margin-top: 20px; margin-bottom: 10px;">Final Memory Blocks</h3><div style="display: flex; gap: 10px; flex-wrap: wrap;">';
    
    let totalWasted = 0;
    result.final_blocks.forEach((size, idx) => {
        totalWasted += size;
        html += `<div style="background: rgba(59, 130, 246, 0.2); border: 1px solid #3b82f6; padding: 10px 20px; border-radius: 8px;">Block ${idx}<br><b>${size} free</b></div>`;
    });
    html += '</div>';
    
    // Add Metrics for Memory
    html += `
        <div style="margin-top: 20px; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);">
            <h3 style="margin-bottom: 10px; color: var(--accent-1);">Metrics</h3>
            <div><strong>Total Free Space (External Fragmentation):</strong> <span style="color: #3b82f6; font-size: 1.1em;">${totalWasted}</span></div>
            <div><strong>Total Unallocated Process Size:</strong> <span style="color: #ef4444; font-size: 1.1em;">${totalUnallocated}</span></div>
        </div>
    `;
    
    container.innerHTML += html;
}

function drawVirtualMemory(result) {
    const container = document.getElementById('animation-container');
    container.innerHTML = '<h3 style="margin-bottom: 10px;">Page Frames Timeline</h3>';
    
    let html = '<div style="display: flex; overflow-x: auto; gap: 15px; padding-bottom: 15px;">';
    
    result.steps.forEach((step, idx) => {
        const isFault = step.fault;
        const color = isFault ? '#ef4444' : '#10b981';
        
        let col = `<div style="display: flex; flex-direction: column; align-items: center; gap: 5px; opacity: 0; animation: fadeIn 0.3s forwards; animation-delay: ${idx * 0.15}s">`;
        col += `<div style="font-weight: bold; margin-bottom: 5px;">${step.page}</div>`;
        
        step.frames.forEach(f => {
            const val = f === null ? '-' : f;
            col += `<div style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 4px;">${val}</div>`;
        });
        
        if (isFault) {
            col += `<div style="color: ${color}; font-size: 0.8rem; font-weight: bold; margin-top: 5px;">F</div>`;
        }
        
        col += '</div>';
        html += col;
    });
    
    html += '</div>';
    
    const hitCount = result.steps.length - result.total_faults;
    const hitRate = ((hitCount / result.steps.length) * 100).toFixed(2);
    
    // Metric Card
    html += `
        <div style="margin-top: 20px; background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);">
            <h3 style="margin-bottom: 10px; color: var(--accent-1);">Metrics</h3>
            <div><strong>Total Page Faults:</strong> <span style="color: #ef4444; font-size: 1.2rem;">${result.total_faults}</span></div>
            <div><strong>Total Page Hits:</strong> <span style="color: #10b981; font-size: 1.2rem;">${hitCount}</span></div>
            <div><strong>Hit Rate:</strong> <span style="color: #3b82f6; font-size: 1.2rem;">${hitRate}%</span></div>
        </div>
    `;
    
    // Add CSS keyframes for fade in if not exists
    if (!document.getElementById('dynamic-styles')) {
        const style = document.createElement('style');
        style.id = 'dynamic-styles';
        style.innerHTML = `@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`;
        document.head.appendChild(style);
    }
    
    container.innerHTML += html;
}

function drawDiskScheduling(result) {
    const container = document.getElementById('animation-container');
    container.innerHTML = '<h3 style="margin-bottom: 10px;">Disk Head Movement Graph</h3>';
    
    const maxTrack = Math.max(...result.sequence, 200);
    const numSteps = result.sequence.length;
    const svgHeight = Math.max(400, numSteps * 40);
    
    let svgHtml = `<svg width="100%" height="${svgHeight}" style="background: rgba(0,0,0,0.2); border-radius: 8px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 15px; display: block; overflow: visible;">`;
    
    svgHtml += `<text x="5%" y="20" fill="var(--text-muted)" font-size="12" text-anchor="middle">0</text>`;
    svgHtml += `<text x="95%" y="20" fill="var(--text-muted)" font-size="12" text-anchor="middle">${maxTrack}</text>`;
    
    // Draw a subtle line for axis
    svgHtml += `<line x1="5%" y1="25" x2="95%" y2="25" stroke="rgba(255,255,255,0.1)" stroke-width="1" />`;
    
    const points = [];
    result.sequence.forEach((track, idx) => {
        const xPercent = (track / maxTrack) * 90 + 5;
        const yPos = 50 + (idx * ((svgHeight - 80) / Math.max(1, numSteps - 1)));
        points.push({x: xPercent, y: yPos, track: track});
    });
    
    // Draw lines
    for(let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        svgHtml += `<line x1="${p1.x}%" y1="${p1.y}" x2="${p2.x}%" y2="${p2.y}" stroke="var(--primary)" stroke-width="3" style="opacity: 0; animation: fadeIn 0.3s forwards; animation-delay: ${(i + 1) * 0.3}s" />`;
    }
    
    // Draw nodes
    points.forEach((p, idx) => {
        const isStart = idx === 0;
        const color = isStart ? '#ef4444' : 'var(--accent-1)';
        svgHtml += `
            <g style="opacity: 0; animation: fadeIn 0.3s forwards; animation-delay: ${idx * 0.3}s">
                <circle cx="${p.x}%" cy="${p.y}" r="6" fill="${color}" stroke="white" stroke-width="2" />
                <text x="${p.x}%" y="${p.y - 12}" fill="white" font-size="12" text-anchor="middle" font-weight="bold">${p.track}</text>
            </g>
        `;
    });
    
    svgHtml += '</svg>';
    
    // Fallback simple sequence
    svgHtml += '<div style="background: rgba(0,0,0,0.2); padding: 10px 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1); font-family: monospace; white-space: pre-wrap; overflow-x: auto; margin-bottom: 20px;">';
    svgHtml += `<span style="color: var(--text-muted);">Sequence:</span> ` + result.sequence.join(' &rarr; ');
    svgHtml += '</div>';
    
    container.innerHTML += svgHtml;
    
    let html = `
        <div style="background: rgba(0,0,0,0.2); padding: 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);">
            <h3 style="margin-bottom: 10px; color: var(--accent-1);">Metrics</h3>
            <div><strong>Total Head Movement:</strong> <span style="color: #3b82f6; font-size: 1.5rem; font-weight: bold;">${result.total_movement} cylinders</span></div>
        </div>
    `;
    
    container.innerHTML += html;
}
