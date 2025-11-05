import * as THREE from 'three';

export class SensorManager {
    constructor(robot, environment) {
        this.robot = robot;
        this.environment = environment;

        this.sensorCount = 12;
        this.sensorRange = 5.0;
        this.sensorReadings = new Array(this.sensorCount).fill(this.sensorRange);

        this.visualizationEnabled = true;
        this.sensorLines = [];

        this.createVisualization();
    }

    createVisualization() {
        const lineMaterial = new THREE.LineBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.6
        });

        for (let i = 0; i < this.sensorCount; i++) {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(6);
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            const line = new THREE.Line(geometry, lineMaterial);
            line.visible = this.visualizationEnabled;
            this.robot.scene.add(line);
            this.sensorLines.push(line);
        }
    }

    update() {
        const sensorOrigin = this.robot.getSensorPosition();
        const angleStep = (Math.PI * 2) / this.sensorCount;

        for (let i = 0; i < this.sensorCount; i++) {
            const angle = this.robot.rotation + (i * angleStep) - Math.PI;

            const direction = new THREE.Vector3(
                Math.sin(angle),
                0,
                Math.cos(angle)
            ).normalize();

            const result = this.environment.raycast(sensorOrigin, direction, this.sensorRange);
            this.sensorReadings[i] = result.distance;

            if (this.visualizationEnabled) {
                const line = this.sensorLines[i];
                const positions = line.geometry.attributes.position.array;

                positions[0] = sensorOrigin.x;
                positions[1] = sensorOrigin.y;
                positions[2] = sensorOrigin.z;

                const endPoint = sensorOrigin.clone().add(direction.multiplyScalar(result.distance));
                positions[3] = endPoint.x;
                positions[4] = endPoint.y;
                positions[5] = endPoint.z;

                line.geometry.attributes.position.needsUpdate = true;

                line.material.color.setHex(result.hit ? 0xff0000 : 0x00ff00);
            }
        }
    }

    getMinimumDistance() {
        return Math.min(...this.sensorReadings);
    }

    getReadingsInSector(startAngle, endAngle) {
        const angleStep = (Math.PI * 2) / this.sensorCount;
        const readings = [];

        for (let i = 0; i < this.sensorCount; i++) {
            const angle = (i * angleStep) - Math.PI;

            if (angle >= startAngle && angle <= endAngle) {
                readings.push({
                    angle: angle,
                    distance: this.sensorReadings[i]
                });
            }
        }

        return readings;
    }

    getFrontSensors() {
        const frontSector = Math.PI / 3;
        return this.getReadingsInSector(-frontSector / 2, frontSector / 2);
    }

    getLeftSensors() {
        return this.getReadingsInSector(Math.PI / 4, Math.PI * 3 / 4);
    }

    getRightSensors() {
        return this.getReadingsInSector(-Math.PI * 3 / 4, -Math.PI / 4);
    }

    setVisualization(enabled) {
        this.visualizationEnabled = enabled;
        this.sensorLines.forEach(line => {
            line.visible = enabled;
        });
    }

    getSensorData() {
        return {
            readings: this.sensorReadings.map(r => r.toFixed(2)),
            minDistance: this.getMinimumDistance().toFixed(2),
            frontClear: this.getFrontSensors().every(s => s.distance > 1.5)
        };
    }
}
