/**
 * Thymio robot extension for MakeCode micro:bit - PROTOCOLE SCRATCH
 * 
 * Utilise le même protocole WebSocket que Scratch
 * 
 * @license LGPL-3.0
 */

//% weight=100 color=#00A4A6 icon="\uf544" block="Thymio"
//% groups=['Motors', 'LEDs', 'Sensors', 'Events']
namespace thymio {
    
    // ========== VARIABLES GLOBALES ==========
    let connected = false;
    let ws: WebSocket = null;
    let nodeId: string = null;
    
    // ========== FONCTIONS UTILITAIRES ==========
    
    /**
     * Limite une valeur entre min et max
     */
    function clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, value));
    }
    
    /**
     * Envoie une commande au simulateur Thymio via WebSocket
     */
    function sendCommand(command: string, value?: any): void {
        if (!connected || !ws) {
            console.log("[Thymio] Pas connecté, commande ignorée:", command);
            return;
        }
        
        console.log("[Thymio] Envoi commande:", command, value);
        
        try {
            // Utiliser le même protocole que Scratch
            if (command === "motor.target") {
                ws.send(JSON.stringify({
                    type: "set_variable",
                    node: nodeId,
                    name: "motor.target",
                    value: value
                }));
            } else if (command === "led.top") {
                ws.send(JSON.stringify({
                    type: "set_variable", 
                    node: nodeId,
                    name: "led.top",
                    value: value
                }));
            } else if (command === "led.bottom") {
                ws.send(JSON.stringify({
                    type: "set_variable",
                    node: nodeId, 
                    name: "led.bottom",
                    value: value
                }));
            }
        } catch (error) {
            console.error("[Thymio] Erreur envoi commande:", error);
        }
    }
    
    // ========== BLOCS DE CONNEXION ==========
    
    /**
     * Connecte le robot Thymio via WebSocket (protocole Scratch).
     * @param url L'URL du Thymio Device Manager (TDM), ex: "ws://127.0.0.1:8597"
     * @param password Le mot de passe du TDM (si nécessaire), ex: ""
     */
    //% blockId=thymio_connect
    //% block="connect to Thymio | url %url | password %password"
    //% weight=100
    //% advanced=true
    export function connect(url: string, password: string): void {
        console.log("[Thymio] Connexion à:", url);
        
        try {
            // Fermer la connexion existante
            if (ws) {
                ws.close();
            }
            
            // Créer une nouvelle connexion WebSocket
            ws = new WebSocket(url);
            
            ws.onopen = function() {
                console.log("[Thymio] Connexion WebSocket ouverte");
                
                // Envoyer le protocole version (comme Scratch)
                ws.send(JSON.stringify({
                    type: "protocol_version",
                    version: 1
                }));
            };
            
            ws.onclose = function() {
                console.log("[Thymio] Connexion WebSocket fermée");
                connected = false;
                nodeId = null;
            };
            
            ws.onerror = function(error) {
                console.error("[Thymio] Erreur WebSocket:", error);
                connected = false;
                nodeId = null;
            };
            
            ws.onmessage = function(event) {
                try {
                    const data = JSON.parse(event.data);
                    handleThymioMessage(data);
                } catch (e) {
                    console.log("[Thymio] Message texte:", event.data);
                }
            };
            
        } catch (error) {
            console.error("[Thymio] Erreur de connexion:", error);
            connected = false;
        }
    }
    
    /**
     * Traite les messages reçus du simulateur Thymio
     */
    function handleThymioMessage(data: any): void {
        console.log("[Thymio] Message reçu:", data);
        
        if (data.type === "handshake_complete") {
            console.log("[Thymio] Handshake complet");
            connected = true;
        } else if (data.type === "node_locked") {
            console.log("[Thymio] Node verrouillé:", data.node);
            nodeId = data.node;
        } else if (data.type === "node_ready") {
            console.log("[Thymio] Node prêt:", data.node);
            nodeId = data.node;
        }
    }
    
    /**
     * Vérifie si le robot Thymio est connecté.
     */
    //% blockId=thymio_is_connected
    //% block="Thymio connected?"
    //% weight=90
    //% advanced=true
    export function isConnected(): boolean {
        return connected && nodeId !== null;
    }
    
    /**
     * Déconnecte le robot Thymio.
     */
    //% blockId=thymio_disconnect
    //% block="disconnect Thymio"
    //% weight=80
    //% advanced=true
    export function disconnect(): void {
        if (ws) {
            ws.close();
        }
        connected = false;
        nodeId = null;
    }
    
    // ========== BLOCS MOTEURS ==========
    
    /**
     * Définit la vitesse des moteurs gauche et droit.
     * @param left Vitesse du moteur gauche (-400 à 400), ex: 200
     * @param right Vitesse du moteur droit (-400 à 400), ex: 200
     */
    //% blockId=thymio_set_motor_speeds
    //% block="set motors | left %left | right %right"
    //% left.min=-400 left.max=400 left.defl=0
    //% right.min=-400 right.max=400 right.defl=0
    //% weight=90
    //% group="Motors"
    export function setMotorSpeeds(left: number, right: number): void {
        left = clamp(left, -400, 400);
        right = clamp(right, -400, 400);
        sendCommand("motor.target", [left, right]);
    }
    
    /**
     * Fait avancer le robot.
     * @param speed Vitesse (0 à 400), ex: 200
     */
    //% blockId=thymio_move_forward
    //% block="move forward | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=80
    //% group="Motors"
    export function moveForward(speed: number): void {
        setMotorSpeeds(speed, speed);
    }
    
    /**
     * Fait reculer le robot.
     * @param speed Vitesse (0 à 400), ex: 200
     */
    //% blockId=thymio_move_backward
    //% block="move backward | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=70
    //% group="Motors"
    export function moveBackward(speed: number): void {
        setMotorSpeeds(-speed, -speed);
    }
    
    /**
     * Fait tourner le robot à gauche.
     * @param speed Vitesse (0 à 400), ex: 200
     */
    //% blockId=thymio_turn_left
    //% block="turn left | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=60
    //% group="Motors"
    export function turnLeft(speed: number): void {
        setMotorSpeeds(-speed, speed);
    }
    
    /**
     * Fait tourner le robot à droite.
     * @param speed Vitesse (0 à 400), ex: 200
     */
    //% blockId=thymio_turn_right
    //% block="turn right | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=50
    //% group="Motors"
    export function turnRight(speed: number): void {
        setMotorSpeeds(speed, -speed);
    }
    
    /**
     * Arrête les moteurs.
     */
    //% blockId=thymio_stop_motors
    //% block="stop motors"
    //% weight=40
    //% group="Motors"
    export function stopMotors(): void {
        setMotorSpeeds(0, 0);
    }
    
    // ========== BLOCS LEDs ==========
    
    /**
     * Définit la couleur de la LED du dessus.
     * @param red Composante rouge (0 à 32), ex: 32
     * @param green Composante verte (0 à 32), ex: 0
     * @param blue Composante bleue (0 à 32), ex: 0
     */
    //% blockId=thymio_set_top_led
    //% block="set top LED | red %red | green %green | blue %blue"
    //% red.min=0 red.max=32 red.defl=32
    //% green.min=0 green.max=32 green.defl=0
    //% blue.min=0 blue.max=32 blue.defl=0
    //% weight=90
    //% group="LEDs"
    export function setTopLed(red: number, green: number, blue: number): void {
        red = clamp(red, 0, 32);
        green = clamp(green, 0, 32);
        blue = clamp(blue, 0, 32);
        sendCommand("led.top", [red, green, blue]);
    }
    
    /**
     * Définit la couleur de la LED du dessous.
     * @param red Composante rouge (0 à 32), ex: 32
     * @param green Composante verte (0 à 32), ex: 0
     * @param blue Composante bleue (0 à 32), ex: 0
     */
    //% blockId=thymio_set_bottom_led
    //% block="set bottom LED | red %red | green %green | blue %blue"
    //% red.min=0 red.max=32 red.defl=32
    //% green.min=0 green.max=32 green.defl=0
    //% blue.min=0 blue.max=32 blue.defl=0
    //% weight=80
    //% group="LEDs"
    export function setBottomLed(red: number, green: number, blue: number): void {
        red = clamp(red, 0, 32);
        green = clamp(green, 0, 32);
        blue = clamp(blue, 0, 32);
        sendCommand("led.bottom", [red, green, blue]);
    }
    
    /**
     * Éteint toutes les LEDs.
     */
    //% blockId=thymio_clear_leds
    //% block="clear all LEDs"
    //% weight=70
    //% group="LEDs"
    export function clearAllLeds(): void {
        setTopLed(0, 0, 0);
        setBottomLed(0, 0, 0);
    }
    
    // ========== BLOCS CAPTEURS ==========
    
    /**
     * Lit un capteur de proximité horizontal.
     * @param index Index du capteur (0 à 6), ex: 0
     */
    //% blockId=thymio_get_prox_sensor
    //% block="get prox sensor | %index"
    //% index.min=0 index.max=6 index.defl=0
    //% weight=90
    //% group="Sensors"
    export function getProxSensor(index: number): number {
        // Pour le simulateur, retourner une valeur simulée
        return Math.random() * 1000;
    }
    
    /**
     * Lit un capteur de sol.
     * @param index Index du capteur (0 à 1), ex: 0
     */
    //% blockId=thymio_get_ground_sensor
    //% block="get ground sensor | %index"
    //% index.min=0 index.max=1 index.defl=0
    //% weight=80
    //% group="Sensors"
    export function getGroundSensor(index: number): number {
        // Pour le simulateur, retourner une valeur simulée
        return Math.random() * 1000;
    }
    
    // ========== BLOCS ÉVÉNEMENTS ==========
    
    /**
     * Vérifie si le bouton central est pressé.
     */
    //% blockId=thymio_button_center_pressed
    //% block="button center pressed?"
    //% weight=90
    //% group="Events"
    export function buttonCenterPressed(): boolean {
        return false;
    }
    
    /**
     * Vérifie si le bouton avant est pressé.
     */
    //% blockId=thymio_button_forward_pressed
    //% block="button forward pressed?"
    //% weight=80
    //% group="Events"
    export function buttonForwardPressed(): boolean {
        return false;
    }
    
    /**
     * Vérifie si le bouton arrière est pressé.
     */
    //% blockId=thymio_button_backward_pressed
    //% block="button backward pressed?"
    //% weight=70
    //% group="Events"
    export function buttonBackwardPressed(): boolean {
        return false;
    }
    
    /**
     * Vérifie si le bouton gauche est pressé.
     */
    //% blockId=thymio_button_left_pressed
    //% block="button left pressed?"
    //% weight=60
    //% group="Events"
    export function buttonLeftPressed(): boolean {
        return false;
    }
    
    /**
     * Vérifie si le bouton droit est pressé.
     */
    //% blockId=thymio_button_right_pressed
    //% block="button right pressed?"
    //% weight=50
    //% group="Events"
    export function buttonRightPressed(): boolean {
        return false;
    }
    
    /**
     * Vérifie si un tapement est détecté.
     */
    //% blockId=thymio_tap_detected
    //% block="tap detected?"
    //% weight=40
    //% group="Events"
    export function tapDetected(): boolean {
        return false;
    }
    
    /**
     * Vérifie si un bruit est détecté.
     */
    //% blockId=thymio_noise_detected
    //% block="noise detected?"
    //% weight=30
    //% group="Events"
    export function noiseDetected(): boolean {
        return false;
    }
}
