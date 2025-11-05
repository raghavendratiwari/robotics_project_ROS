import * as THREE from 'three';

export class ObstacleAvoidance {
    constructor(robot, sensorManager) {
        this.robot = robot;
        this.sensorManager = sensorManager;

        this.safeDistance = 2.0;
        this.criticalDistance = 1.0;
        this.enabled = false;

        this.state = 'exploring';
        this.turnDirection = 0;
        this.avoidanceTimer = 0;
    }

    enable() {
        this.enabled = true;
        this.state = 'exploring';
    }

    disable() {
        this.enabled = false;
        this.robot.stop();
    }

    update(deltaTime) {
        if (!this.enabled) return;

        const frontSensors = this.sensorManager.getFrontSensors();
        const leftSensors = this.sensorManager.getLeftSensors();
        const rightSensors = this.sensorManager.getRightSensors();

        const minFrontDistance = Math.min(...frontSensors.map(s => s.distance));
        const minLeftDistance = Math.min(...leftSensors.map(s => s.distance));
        const minRightDistance = Math.min(...rightSensors.map(s => s.distance));

        const avgLeftDistance = leftSensors.reduce((sum, s) => sum + s.distance, 0) / leftSensors.length;
        const avgRightDistance = rightSensors.reduce((sum, s) => sum + s.distance, 0) / rightSensors.length;

        if (this.state === 'exploring') {
            if (minFrontDistance < this.safeDistance) {
                this.state = 'avoiding';
                this.turnDirection = avgLeftDistance > avgRightDistance ? 1 : -1;
                this.avoidanceTimer = 0;
            } else {
                const speed = this.robot.maxSpeed * 0.7;
                let angularVelocity = 0;

                if (minLeftDistance < this.safeDistance) {
                    angularVelocity = -this.robot.turnRate * 0.3;
                } else if (minRightDistance < this.safeDistance) {
                    angularVelocity = this.robot.turnRate * 0.3;
                }

                this.robot.setVelocity(speed, angularVelocity);
            }
        } else if (this.state === 'avoiding') {
            this.avoidanceTimer += deltaTime;

            if (minFrontDistance < this.criticalDistance) {
                this.robot.setVelocity(-this.robot.maxSpeed * 0.3, this.turnDirection * this.robot.turnRate);
            } else if (minFrontDistance < this.safeDistance) {
                const turnSpeed = THREE.MathUtils.lerp(
                    this.robot.turnRate * 0.5,
                    this.robot.turnRate,
                    1 - (minFrontDistance / this.safeDistance)
                );
                this.robot.setVelocity(this.robot.maxSpeed * 0.3, this.turnDirection * turnSpeed);
            } else if (this.avoidanceTimer > 0.5) {
                const clearAhead = frontSensors.every(s => s.distance > this.safeDistance * 1.5);
                if (clearAhead) {
                    this.state = 'exploring';
                    this.avoidanceTimer = 0;
                } else {
                    this.robot.setVelocity(this.robot.maxSpeed * 0.4, this.turnDirection * this.robot.turnRate * 0.7);
                }
            } else {
                this.robot.setVelocity(this.robot.maxSpeed * 0.3, this.turnDirection * this.robot.turnRate);
            }
        }
    }

    setSafeDistance(distance) {
        this.safeDistance = distance;
        this.criticalDistance = distance * 0.5;
    }

    getState() {
        return this.state;
    }
}
