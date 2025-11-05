export class UIController {
    constructor(simulation) {
        this.simulation = simulation;
        this.setupControls();
    }

    setupControls() {
        document.getElementById('manual-mode').addEventListener('click', () => {
            this.setMode('manual');
        });

        document.getElementById('obstacle-mode').addEventListener('click', () => {
            this.setMode('obstacle');
        });

        document.getElementById('path-mode').addEventListener('click', () => {
            this.setMode('path');
        });

        document.getElementById('max-speed').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.simulation.robot.maxSpeed = value;
            document.getElementById('speed-value').textContent = value.toFixed(1);
        });

        document.getElementById('turn-rate').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.simulation.robot.turnRate = value;
            document.getElementById('turn-value').textContent = value.toFixed(1);
        });

        document.getElementById('obstacle-distance').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.simulation.obstacleAvoidance.setSafeDistance(value);
            document.getElementById('obstacle-value').textContent = value.toFixed(1);
        });

        document.getElementById('show-sensors').addEventListener('change', (e) => {
            this.simulation.sensorManager.setVisualization(e.target.checked);
        });

        document.getElementById('show-path').addEventListener('change', (e) => {
            this.simulation.pathFollower.setVisualization(e.target.checked);
        });

        document.getElementById('show-grid').addEventListener('change', (e) => {
            const grid = this.simulation.scene.getObjectByName('grid');
            if (grid) grid.visible = e.target.checked;
        });

        document.getElementById('reset-robot').addEventListener('click', () => {
            this.simulation.robot.reset();
        });

        document.getElementById('generate-obstacles').addEventListener('click', () => {
            this.simulation.environment.generateObstacles();
        });

        document.getElementById('clear-path').addEventListener('click', () => {
            this.simulation.pathFollower.clearPath();
        });

        this.simulation.scene.addEventListener('click', (event) => {
            if (this.simulation.mode === 'path') {
                this.handlePathClick(event);
            }
        });
    }

    setMode(mode) {
        this.simulation.setMode(mode);

        document.querySelectorAll('#control-panel button').forEach(btn => {
            btn.classList.remove('secondary');
        });

        const modeButtons = {
            'manual': 'manual-mode',
            'obstacle': 'obstacle-mode',
            'path': 'path-mode'
        };

        if (modeButtons[mode]) {
            const button = document.getElementById(modeButtons[mode]);
            button.classList.remove('secondary');
            Object.keys(modeButtons).forEach(m => {
                if (m !== mode) {
                    document.getElementById(modeButtons[m]).classList.add('secondary');
                }
            });
        }
    }

    update() {
        const robot = this.simulation.robot;
        const mode = this.simulation.mode;

        const modeNames = {
            'manual': 'Manual',
            'obstacle': 'Obstacle Avoidance',
            'path': 'Path Following'
        };
        document.getElementById('mode-status').textContent = modeNames[mode] || 'Unknown';

        document.getElementById('position-status').textContent =
            `${robot.position.x.toFixed(1)}, ${robot.position.z.toFixed(1)}`;

        const velocity = Math.abs(robot.linearVelocity);
        document.getElementById('velocity-status').textContent = `${velocity.toFixed(2)} m/s`;

        const minDistance = this.simulation.sensorManager.getMinimumDistance();
        const obstacleStatus = minDistance < 1.5 ? 'NEAR' : 'Clear';
        document.getElementById('obstacle-status').textContent = obstacleStatus;
        document.getElementById('obstacle-status').style.color =
            minDistance < 1.5 ? '#ff5722' : '#4CAF50';

        const sensorData = this.simulation.sensorManager.getSensorData();
        const sensorDataElement = document.getElementById('sensor-data');

        let dataText = `Min Distance: ${sensorData.minDistance}m\n`;
        dataText += `Front Clear: ${sensorData.frontClear ? 'YES' : 'NO'}\n`;
        dataText += `\nSensor Readings (m):\n`;

        sensorData.readings.forEach((reading, index) => {
            const angle = ((index * 30) - 180).toString().padStart(4);
            dataText += `[${angle}°] ${reading.padStart(5)}m\n`;
        });

        sensorDataElement.textContent = dataText;
    }
}
