import * as THREE from 'three';
import { Robot } from './robot/Robot.js';
import { Environment } from './environment/Environment.js';
import { ObstacleAvoidance } from './controllers/ObstacleAvoidance.js';
import { PathFollower } from './controllers/PathFollower.js';
import { SensorManager } from './sensors/SensorManager.js';
import { UIController } from './ui/UIController.js';

class RobotSimulation {
    constructor() {
        this.mode = 'manual';
        this.init();
        this.setupEventListeners();
        this.animate();
    }

    init() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a1a);

        const container = document.getElementById('canvas-container');
        const width = container.clientWidth;
        const height = container.clientHeight;

        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        this.camera.position.set(0, 20, 20);
        this.camera.lookAt(0, 0, 0);

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(this.renderer.domElement);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.left = -20;
        directionalLight.shadow.camera.right = 20;
        directionalLight.shadow.camera.top = 20;
        directionalLight.shadow.camera.bottom = -20;
        this.scene.add(directionalLight);

        this.environment = new Environment(this.scene);
        this.robot = new Robot(this.scene);
        this.sensorManager = new SensorManager(this.robot, this.environment);
        this.obstacleAvoidance = new ObstacleAvoidance(this.robot, this.sensorManager);
        this.pathFollower = new PathFollower(this.robot);
        this.uiController = new UIController(this);

        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupEventListeners() {
        this.keys = {};
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === ' ') {
                e.preventDefault();
                this.robot.stop();
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
    }

    onWindowResize() {
        const container = document.getElementById('canvas-container');
        const width = container.clientWidth;
        const height = container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    update(deltaTime) {
        if (this.mode === 'manual') {
            this.handleManualControl();
        } else if (this.mode === 'obstacle') {
            this.obstacleAvoidance.update(deltaTime);
        } else if (this.mode === 'path') {
            this.pathFollower.update(deltaTime);
        }

        this.robot.update(deltaTime);
        this.sensorManager.update();
        this.uiController.update();
    }

    handleManualControl() {
        const speed = this.robot.maxSpeed;
        const turnRate = this.robot.turnRate;

        if (this.keys['w'] || this.keys['arrowup']) {
            this.robot.setVelocity(speed, 0);
        } else if (this.keys['s'] || this.keys['arrowdown']) {
            this.robot.setVelocity(-speed * 0.5, 0);
        } else if (this.keys['a'] || this.keys['arrowleft']) {
            this.robot.setVelocity(0, turnRate);
        } else if (this.keys['d'] || this.keys['arrowright']) {
            this.robot.setVelocity(0, -turnRate);
        } else {
            this.robot.stop();
        }
    }

    setMode(mode) {
        this.mode = mode;
        this.robot.stop();

        if (mode === 'obstacle') {
            this.obstacleAvoidance.enable();
        } else if (mode === 'path' && this.pathFollower.path.length === 0) {
            this.pathFollower.generateSamplePath();
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const deltaTime = Math.min(0.05, this.clock?.getDelta() || 0.016);
        if (!this.clock) {
            this.clock = new THREE.Clock();
        }

        this.update(deltaTime);
        this.renderer.render(this.scene, this.camera);
    }
}

new RobotSimulation();
