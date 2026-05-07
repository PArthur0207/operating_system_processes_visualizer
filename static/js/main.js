const algorithms = {
    cpu: [
        { id: 'fcfs', name: 'First Come First Serve (FCFS)' },
        { id: 'sjf_np', name: 'Shortest Job First (Non-Preemptive)' },
        { id: 'sjf_p', name: 'Shortest Job First (Preemptive / SRTF)' },
        { id: 'priority_np', name: 'Priority (Non-Preemptive)' },
        { id: 'priority_p', name: 'Priority (Preemptive)' },
        { id: 'rr', name: 'Round Robin (RR)' },
        { id: 'hrrn', name: 'Highest Response Ratio Next (HRRN)' },
        { id: 'mlq', name: 'Multilevel Queue (MLQ)' },
        { id: 'mlfq', name: 'Multilevel Feedback Queue (MLFQ)' }
    ],
    memory: [
        { id: 'first_fit', name: 'First Fit' },
        { id: 'best_fit', name: 'Best Fit' },
        { id: 'worst_fit', name: 'Worst Fit' },
        { id: 'next_fit', name: 'Next Fit' },
        { id: 'best_available_fit', name: 'Best Available Fit' }
    ],
    vmemory: [
        { id: 'fifo', name: 'FIFO' },
        { id: 'lru', name: 'LRU' },
        { id: 'optimal', name: 'Optimal' },
        { id: 'lru_approx', name: 'LRU Approximation (Second Chance)' },
        { id: 'counting', name: 'Counting Based (LFU/MFU)' }
    ],
    disk: [
        { id: 'fcfs_disk', name: 'FCFS' },
        { id: 'sstf', name: 'SSTF' },
        { id: 'scan', name: 'SCAN' },
        { id: 'cscan', name: 'C-SCAN' },
        { id: 'look', name: 'LOOK' },
        { id: 'clook', name: 'C-LOOK' }
    ]
};

let currentCategory = null;
let currentAlgorithm = null;
let processCount = 0;

document.addEventListener('DOMContentLoaded', () => {
    // 1. Category Selection
    const cards = document.querySelectorAll('.card');
    const algoSection = document.getElementById('algorithm-selection');
    const algoDropdown = document.getElementById('algorithm-dropdown');
    const inputSection = document.getElementById('input-section');
    const vizSection = document.getElementById('visualization-section');

    cards.forEach(card => {
        card.addEventListener('click', () => {
            // Remove selection from others
            cards.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            
            currentCategory = card.dataset.category;
            populateAlgorithms(currentCategory);
            
            // Show algorithm section
            algoSection.classList.remove('hidden');
            algoSection.style.display = 'block';
            setTimeout(() => {
                algoSection.style.opacity = '1';
                algoSection.style.transform = 'translateY(0)';
            }, 10);

            // Hide subsequent sections if changing category
            inputSection.classList.add('hidden');
            inputSection.style.display = 'none';
            vizSection.classList.add('hidden');
            vizSection.style.display = 'none';
        });
    });

    // 2. Algorithm Selection
    algoDropdown.addEventListener('change', (e) => {
        if (e.target.value) {
            currentAlgorithm = e.target.value;
            generateInputFields();
            
            inputSection.classList.remove('hidden');
            inputSection.style.display = 'block';
            setTimeout(() => {
                inputSection.style.opacity = '1';
                inputSection.style.transform = 'translateY(0)';
            }, 10);
            
            vizSection.classList.add('hidden');
            vizSection.style.display = 'none';
        }
    });

    // 3. Simulate Button
    document.getElementById('simulate-btn').addEventListener('click', () => {
        vizSection.classList.remove('hidden');
        vizSection.style.display = 'block';
        setTimeout(() => {
            vizSection.style.opacity = '1';
            vizSection.style.transform = 'translateY(0)';
            
            // Call render logic
            runSimulation();
            
            // Scroll to visualization
            setTimeout(() => {
                vizSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 50);
        }, 10);
    });
    
    // 4. Reset Button
    document.getElementById('reset-btn').addEventListener('click', () => {
        document.getElementById('animation-container').innerHTML = '';
        vizSection.classList.add('hidden');
        vizSection.style.display = 'none';
    });
});

function populateAlgorithms(category) {
    const dropdown = document.getElementById('algorithm-dropdown');
    dropdown.innerHTML = '<option value="" disabled selected>-- Choose Algorithm --</option>';
    
    algorithms[category].forEach(algo => {
        const option = document.createElement('option');
        option.value = algo.id;
        option.textContent = algo.name;
        dropdown.appendChild(option);
    });
}

function generateInputFields() {
    const container = document.getElementById('dynamic-inputs');
    container.innerHTML = ''; // Clear previous
    processCount = 0;
    
    if (currentCategory === 'cpu') {
        // Shared fields for CPU
        if (currentAlgorithm === 'rr') {
            container.innerHTML += `
                <div class="input-group">
                    <label>Time Quantum</label>
                    <input type="number" id="time-quantum" value="2" min="1">
                </div>
            `;
        }
        
        container.innerHTML += `<div id="process-list"></div>`;
        container.innerHTML += `<button id="add-process-btn" class="add-btn">+ Add Process</button>`;
        
        // Add event listener to new button
        document.getElementById('add-process-btn').addEventListener('click', () => addCpuProcessRow());
        
        // Add 3 default rows
        addCpuProcessRow();
        addCpuProcessRow();
        addCpuProcessRow();
    } else if (currentCategory === 'memory') {
        container.innerHTML = `
            <div class="input-group">
                <label>Memory Block Sizes (comma separated)</label>
                <input type="text" id="mem-blocks" value="100, 500, 200, 300, 600">
            </div>
            <div class="input-group">
                <label>Process Sizes to Allocate (comma separated)</label>
                <input type="text" id="mem-processes" value="212, 417, 112, 426">
            </div>
        `;
    } else if (currentCategory === 'vmemory') {
        container.innerHTML = `
            <div class="input-group">
                <label>Number of Frames</label>
                <input type="number" id="vm-frames" value="3" min="1">
            </div>
            <div class="input-group">
                <label>Page Reference String (comma separated)</label>
                <input type="text" id="vm-ref" value="7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1">
            </div>
        `;
    } else if (currentCategory === 'disk') {
        container.innerHTML = `
            <div class="input-group">
                <label>Total Tracks</label>
                <input type="number" id="disk-total" value="200" min="1">
            </div>
            <div class="input-group">
                <label>Initial Head Position</label>
                <input type="number" id="disk-head" value="50" min="0">
            </div>
            <div class="input-group">
                <label>Track Request Sequence (comma separated)</label>
                <input type="text" id="disk-sequence" value="82, 170, 43, 140, 24, 16, 190">
            </div>
        `;
        if (['scan', 'cscan', 'look', 'clook'].includes(currentAlgorithm)) {
            container.innerHTML += `
                <div class="input-group">
                    <label>Initial Direction</label>
                    <select id="disk-direction">
                        <option value="right">Right (Towards larger numbers)</option>
                        <option value="left">Left (Towards 0)</option>
                    </select>
                </div>
            `;
        }
    }
}

function addCpuProcessRow() {
    processCount++;
    const list = document.getElementById('process-list');
    
    const needsPriority = currentAlgorithm === 'priority_np' || currentAlgorithm === 'priority_p';
    
    const row = document.createElement('div');
    row.className = 'process-row';
    row.id = `process-row-${processCount}`;
    
    let html = `
        <label>Process ID
            <input type="text" class="proc-id" value="P${processCount}" readonly>
        </label>
        <label>Arrival Time
            <input type="number" class="proc-at" value="0" min="0">
        </label>
        <label>Burst Time
            <input type="number" class="proc-bt" value="5" min="1">
        </label>
    `;
    
    if (needsPriority) {
        html += `
            <label>Priority (Lower # = Higher Prio)
                <input type="number" class="proc-prio" value="1" min="1">
            </label>
        `;
    }
    
    html += `<button class="remove-btn" onclick="document.getElementById('process-row-${processCount}').remove()">X</button>`;
    
    row.innerHTML = html;
    list.appendChild(row);
}
