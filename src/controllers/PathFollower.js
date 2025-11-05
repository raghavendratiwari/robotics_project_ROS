import * as THREE from 'three';

export class PathFollower {
    constructor(robot) {
        this.robot = robot;
        this.path = [];
        this.currentWaypointIndex = 0;
        this.waypointReachThreshold = 0.5;
        this.lookaheadDistance = 1.5;

        this.pathLine = null;
        this.waypointMarkers = [];
        this.createPathVisualization();
    }

    createPathVisualization() {
        const lineMaterial = new THREE.LineBasicMaterial({
            color: 0xffeb3b,
            linewidth: 2
        });

        const geometry = new THREE.BufferGeometry();
        this.pathLine = new THREE.Line(geometry, lineMaterial);
        this.robot.scene.add(this.pathLine);
    }

    generateSamplePath() {
        this.path = [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(3, 0, 3),
            new THREE.Vector3(6, 0, 3),
            new THREE.Vector3(6, 0, -3),
            new THREE.Vector3(0, 0, -6),
            new THREE.Vector3(-6, 0, -3),
            new THREE.Vector3(-3, 0, 0),
            new THREE.Vector3(0, 0, 0)
        ];

        this.currentWaypointIndex = 0;
        this.updatePathVisualization();
    }

    setPath(waypoints) {
        this.path = waypoints.map(wp => new THREE.Vector3(wp.x, 0, wp.z));
        this.currentWaypointIndex = 0;
        this.updatePathVisualization();
    }

    clearPath() {
        this.path = [];
        this.currentWaypointIndex = 0;
        this.updatePathVisualization();
    }

    updatePathVisualization() {
        this.waypointMarkers.forEach(marker => this.robot.scene.remove(marker));
        this.waypointMarkers = [];

        if (this.path.length === 0) {
            this.pathLine.geometry.setFromPoints([]);
            return;
        }

        this.pathLine.geometry.setFromPoints(this.path);

        const markerGeometry = new THREE.SphereGeometry(0.2, 16, 16);
        this.path.forEach((point, index) => {
            const color = index === this.currentWaypointIndex ? 0x00ff00 :
                         index < this.currentWaypointIndex ? 0x888888 : 0xffeb3b;

            const material = new THREE.MeshStandardMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: 0.5
            });

            const marker = new THREE.Mesh(markerGeometry, material);
            marker.position.copy(point);
            marker.position.y = 0.2;
            this.robot.scene.add(marker);
            this.waypointMarkers.push(marker);
        });
    }

    update(deltaTime) {
        if (this.path.length === 0 || this.currentWaypointIndex >= this.path.length) {
            this.robot.stop();
            return;
        }

        const targetWaypoint = this.path[this.currentWaypointIndex];
        const robotPos = this.robot.position;

        const distanceToWaypoint = robotPos.distanceTo(targetWaypoint);

        if (distanceToWaypoint < this.waypointReachThreshold) {
            this.currentWaypointIndex++;
            this.updatePathVisualization();

            if (this.currentWaypointIndex >= this.path.length) {
                this.robot.stop();
                return;
            }
            return;
        }

        let lookaheadPoint = targetWaypoint.clone();
        if (this.currentWaypointIndex < this.path.length - 1 && distanceToWaypoint < this.lookaheadDistance) {
            const nextWaypoint = this.path[this.currentWaypointIndex + 1];
            const alpha = THREE.MathUtils.clamp(
                (this.lookaheadDistance - distanceToWaypoint) / this.lookaheadDistance,
                0,
                1
            );
            lookaheadPoint = new THREE.Vector3().lerpVectors(targetWaypoint, nextWaypoint, alpha);
        }

        const directionToTarget = new THREE.Vector3()
            .subVectors(lookaheadPoint, robotPos)
            .normalize();

        const targetAngle = Math.atan2(directionToTarget.x, directionToTarget.z);
        let angleDiff = targetAngle - this.robot.rotation;

        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        const turnThreshold = Math.PI / 6;
        let speed = this.robot.maxSpeed * 0.8;
        let angularVelocity = 0;

        if (Math.abs(angleDiff) > turnThreshold) {
            speed *= 0.5;
            angularVelocity = Math.sign(angleDiff) * this.robot.turnRate *
                             Math.min(Math.abs(angleDiff) / (Math.PI / 2), 1);
        } else {
            angularVelocity = angleDiff * 2;
        }

        if (distanceToWaypoint < 1.5) {
            speed *= distanceToWaypoint / 1.5;
        }

        this.robot.setVelocity(speed, angularVelocity);
    }

    setVisualization(enabled) {
        this.pathLine.visible = enabled;
        this.waypointMarkers.forEach(marker => {
            marker.visible = enabled;
        });
    }

    isPathComplete() {
        return this.currentWaypointIndex >= this.path.length;
    }

    getCurrentProgress() {
        if (this.path.length === 0) return 0;
        return (this.currentWaypointIndex / this.path.length) * 100;
    }
}
