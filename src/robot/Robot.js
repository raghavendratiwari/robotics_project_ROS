import * as THREE from 'three';

export class Robot {
    constructor(scene) {
        this.scene = scene;
        this.position = new THREE.Vector3(0, 0, 0);
        this.rotation = 0;
        this.linearVelocity = 0;
        this.angularVelocity = 0;
        this.targetLinearVelocity = 0;
        this.targetAngularVelocity = 0;

        this.maxSpeed = 1.0;
        this.turnRate = 1.0;
        this.acceleration = 2.0;
        this.deceleration = 4.0;

        this.width = 0.6;
        this.length = 0.8;
        this.height = 0.4;

        this.createMesh();
    }

    createMesh() {
        this.group = new THREE.Group();

        const bodyGeometry = new THREE.BoxGeometry(this.length, this.height, this.width);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0x2196F3,
            metalness: 0.3,
            roughness: 0.7
        });
        this.body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        this.body.castShadow = true;
        this.body.receiveShadow = true;
        this.body.position.y = this.height / 2;
        this.group.add(this.body);

        const frontGeometry = new THREE.BoxGeometry(0.1, this.height * 0.6, this.width * 0.8);
        const frontMaterial = new THREE.MeshStandardMaterial({ color: 0xffeb3b });
        const front = new THREE.Mesh(frontGeometry, frontMaterial);
        front.position.set(this.length / 2 + 0.05, this.height / 2, 0);
        this.group.add(front);

        const wheelGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 16);
        const wheelMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            metalness: 0.5,
            roughness: 0.8
        });

        const wheelPositions = [
            [this.length / 3, -0.05, this.width / 2 + 0.05],
            [this.length / 3, -0.05, -this.width / 2 - 0.05],
            [-this.length / 3, -0.05, this.width / 2 + 0.05],
            [-this.length / 3, -0.05, -this.width / 2 - 0.05]
        ];

        this.wheels = [];
        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(pos[0], pos[1], pos[2]);
            wheel.castShadow = true;
            this.wheels.push(wheel);
            this.group.add(wheel);
        });

        const sensorGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16);
        const sensorMaterial = new THREE.MeshStandardMaterial({
            color: 0xff5722,
            emissive: 0xff5722,
            emissiveIntensity: 0.3
        });
        this.sensor = new THREE.Mesh(sensorGeometry, sensorMaterial);
        this.sensor.position.set(0, this.height + 0.05, 0);
        this.group.add(this.sensor);

        this.scene.add(this.group);
        this.updateMeshTransform();
    }

    setVelocity(linear, angular) {
        this.targetLinearVelocity = Math.max(-this.maxSpeed * 0.5, Math.min(this.maxSpeed, linear));
        this.targetAngularVelocity = Math.max(-this.turnRate, Math.min(this.turnRate, angular));
    }

    stop() {
        this.targetLinearVelocity = 0;
        this.targetAngularVelocity = 0;
    }

    update(deltaTime) {
        const accel = this.targetLinearVelocity > this.linearVelocity ? this.acceleration : this.deceleration;
        this.linearVelocity += Math.sign(this.targetLinearVelocity - this.linearVelocity) *
                               Math.min(Math.abs(this.targetLinearVelocity - this.linearVelocity), accel * deltaTime);

        const angularAccel = 8.0;
        this.angularVelocity += Math.sign(this.targetAngularVelocity - this.angularVelocity) *
                                Math.min(Math.abs(this.targetAngularVelocity - this.angularVelocity), angularAccel * deltaTime);

        this.rotation += this.angularVelocity * deltaTime;

        const dx = Math.sin(this.rotation) * this.linearVelocity * deltaTime;
        const dz = Math.cos(this.rotation) * this.linearVelocity * deltaTime;

        this.position.x += dx;
        this.position.z += dz;

        this.wheels.forEach((wheel, index) => {
            wheel.rotation.x += this.linearVelocity * deltaTime * 3;
        });

        this.updateMeshTransform();
    }

    updateMeshTransform() {
        this.group.position.copy(this.position);
        this.group.rotation.y = this.rotation;
    }

    getForwardVector() {
        return new THREE.Vector3(Math.sin(this.rotation), 0, Math.cos(this.rotation));
    }

    getRightVector() {
        return new THREE.Vector3(Math.cos(this.rotation), 0, -Math.sin(this.rotation));
    }

    reset() {
        this.position.set(0, 0, 0);
        this.rotation = 0;
        this.linearVelocity = 0;
        this.angularVelocity = 0;
        this.targetLinearVelocity = 0;
        this.targetAngularVelocity = 0;
        this.updateMeshTransform();
    }

    getSensorPosition() {
        return new THREE.Vector3(
            this.position.x + Math.sin(this.rotation) * (this.length / 2),
            this.position.y + this.height,
            this.position.z + Math.cos(this.rotation) * (this.length / 2)
        );
    }
}
