import * as THREE from 'three';

export class Environment {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.worldSize = 20;
        this.createGround();
        this.createBoundaries();
        this.generateObstacles();
    }

    createGround() {
        const groundGeometry = new THREE.PlaneGeometry(this.worldSize * 2, this.worldSize * 2);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.8,
            metalness: 0.2
        });
        this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.receiveShadow = true;
        this.scene.add(this.ground);

        const gridHelper = new THREE.GridHelper(this.worldSize * 2, 40, 0x444444, 0x333333);
        gridHelper.name = 'grid';
        this.scene.add(gridHelper);
    }

    createBoundaries() {
        const wallHeight = 2;
        const wallThickness = 0.2;
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0x555555,
            roughness: 0.9,
            metalness: 0.1
        });

        const walls = [
            { width: this.worldSize * 2, height: wallHeight, depth: wallThickness,
              position: [0, wallHeight / 2, this.worldSize] },
            { width: this.worldSize * 2, height: wallHeight, depth: wallThickness,
              position: [0, wallHeight / 2, -this.worldSize] },
            { width: wallThickness, height: wallHeight, depth: this.worldSize * 2,
              position: [this.worldSize, wallHeight / 2, 0] },
            { width: wallThickness, height: wallHeight, depth: this.worldSize * 2,
              position: [-this.worldSize, wallHeight / 2, 0] }
        ];

        walls.forEach(wall => {
            const geometry = new THREE.BoxGeometry(wall.width, wall.height, wall.depth);
            const mesh = new THREE.Mesh(geometry, wallMaterial);
            mesh.position.set(...wall.position);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData.isObstacle = true;
            this.scene.add(mesh);
            this.obstacles.push(mesh);
        });
    }

    generateObstacles(count = 8) {
        this.clearDynamicObstacles();

        const shapes = ['box', 'cylinder', 'cone'];
        const colors = [0x4CAF50, 0xFF9800, 0x9C27B0, 0x00BCD4, 0xE91E63];

        for (let i = 0; i < count; i++) {
            const shape = shapes[Math.floor(Math.random() * shapes.length)];
            const color = colors[Math.floor(Math.random() * colors.length)];

            let geometry;
            const size = 0.5 + Math.random() * 1.5;

            if (shape === 'box') {
                geometry = new THREE.BoxGeometry(size, size, size);
            } else if (shape === 'cylinder') {
                geometry = new THREE.CylinderGeometry(size / 2, size / 2, size, 16);
            } else {
                geometry = new THREE.ConeGeometry(size / 2, size, 16);
            }

            const material = new THREE.MeshStandardMaterial({
                color: color,
                roughness: 0.7,
                metalness: 0.3
            });

            const obstacle = new THREE.Mesh(geometry, material);

            let validPosition = false;
            let attempts = 0;
            while (!validPosition && attempts < 50) {
                const x = (Math.random() - 0.5) * this.worldSize * 1.5;
                const z = (Math.random() - 0.5) * this.worldSize * 1.5;

                if (Math.sqrt(x * x + z * z) > 3) {
                    validPosition = true;
                    obstacle.position.set(x, size / 2, z);
                }
                attempts++;
            }

            if (validPosition) {
                obstacle.rotation.y = Math.random() * Math.PI * 2;
                obstacle.castShadow = true;
                obstacle.receiveShadow = true;
                obstacle.userData.isObstacle = true;
                obstacle.userData.isDynamic = true;
                this.scene.add(obstacle);
                this.obstacles.push(obstacle);
            }
        }
    }

    clearDynamicObstacles() {
        this.obstacles = this.obstacles.filter(obstacle => {
            if (obstacle.userData.isDynamic) {
                this.scene.remove(obstacle);
                return false;
            }
            return true;
        });
    }

    getObstacles() {
        return this.obstacles;
    }

    raycast(origin, direction, maxDistance) {
        const raycaster = new THREE.Raycaster(origin, direction, 0, maxDistance);
        const intersections = raycaster.intersectObjects(this.obstacles, false);

        if (intersections.length > 0) {
            return {
                hit: true,
                distance: intersections[0].distance,
                point: intersections[0].point,
                object: intersections[0].object
            };
        }

        return {
            hit: false,
            distance: maxDistance,
            point: null,
            object: null
        };
    }

    isPositionValid(position, radius = 0.5) {
        for (const obstacle of this.obstacles) {
            const obstaclePos = obstacle.position;
            const dx = position.x - obstaclePos.x;
            const dz = position.z - obstaclePos.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            const obstacleRadius = obstacle.geometry.parameters.width ?
                Math.max(obstacle.geometry.parameters.width, obstacle.geometry.parameters.depth) / 2 :
                obstacle.geometry.parameters.radius || 0.5;

            if (distance < radius + obstacleRadius + 0.3) {
                return false;
            }
        }

        if (Math.abs(position.x) > this.worldSize - radius ||
            Math.abs(position.z) > this.worldSize - radius) {
            return false;
        }

        return true;
    }
}
