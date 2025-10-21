/**
 * Thymio robot extension for MakeCode micro:bit
 * Adapted from Scratch 3.0 Thymio extension v2.0
 * 
 * This extension allows communication with Thymio II robot via WebSocket
 * 
 * Original created by Pollen Robotics
 * Adapted for MakeCode - October 2025
 * 
 * @license LGPL-3.0
 */

//% weight=100 color=#00A4A6 icon="\uf544" block="Thymio"
//% groups=['Motors', 'LEDs', 'Sensors', 'Events', 'Advanced']
namespace thymio {
    
    // ========== CONSTANTES ==========
    const TDM_DEFAULT_URL = "ws://127.0.0.1:8597";
    const VMIN = -400;  // Vitesse moteur minimale
    const VMAX = 400;   // Vitesse moteur maximale
    const LMIN = 0;     // Intensité LED minimale
    const LMAX = 32;    // Intensité LED maximale

    // ========== VARIABLES GLOBALES ==========
    let connected = false;
    let wsUrl = TDM_DEFAULT_URL;
    let password = "";
    
    // État des capteurs et événements
    let tap = false;
    let noise = false;
    let buttonCenter = false;
    let buttonForward = false;
    let buttonBackward = false;
    let buttonLeft = false;
    let buttonRight = false;
    
    // Cache des valeurs
    let cachedValues: { [key: string]: number } = {};
    
    // État des LEDs
    let ledsTop: number[] = [0, 0, 0];
    let ledsBottom: number[] = [0, 0, 0];
    let ledsCircle: number[] = [0, 0, 0, 0, 0, 0, 0, 0];

    // ========== FONCTIONS UTILITAIRES ==========

    /**
     * Limite une valeur entre min et max
     */
    function clamp(val: number, min: number, max: number): number {
        return Math.min(Math.max(val, min), max);
    }

    /**
     * Convertit une couleur (0-100) en vecteur RGB
     */
    function makeLedsRGBVector(color: number): number[] {
        const rgb: number[] = [0, 0, 0];
        const c = Math.floor(color * 99 / 100); // Normaliser 0-100 -> 0-99
        
        switch (Math.floor(c / 33)) {
            case 0:
                rgb[0] = 33;
                rgb[1] = c % 33;
                rgb[2] = 0;
                break;
            case 1:
                rgb[0] = 33 - (c % 33);
                rgb[1] = 33;
                rgb[2] = 0;
                break;
            case 2:
                rgb[0] = 0;
                rgb[1] = 33;
                rgb[2] = c % 33;
                break;
        }
        return rgb;
    }

    // ========== CONNEXION ==========

    /**
     * Connect to Thymio robot via WebSocket
     * @param url WebSocket URL (default: ws://127.0.0.1:8597)
     * @param pass Password for connection (optional)
     */
    //% blockId=thymio_connect
    //% block="connect to Thymio | URL %url | password %pass"
    //% url.defl="ws://127.0.0.1:8597"
    //% pass.defl=""
    //% weight=100
    //% group="Advanced"
    export function connect(url: string = TDM_DEFAULT_URL, pass: string = ""): void {
        wsUrl = url;
        password = pass;
        
        // Note: La connexion WebSocket réelle doit être implémentée côté navigateur
        // Cette fonction configure simplement les paramètres
        serial.writeLine("Thymio: Connecting to " + wsUrl);
        connected = true;
    }

    /**
     * Check if Thymio is connected
     */
    //% blockId=thymio_is_connected
    //% block="Thymio connected?"
    //% weight=95
    //% group="Advanced"
    export function isConnected(): boolean {
        return connected;
    }

    /**
     * Disconnect from Thymio
     */
    //% blockId=thymio_disconnect
    //% block="disconnect Thymio"
    //% weight=90
    //% group="Advanced"
    export function disconnect(): void {
        connected = false;
        serial.writeLine("Thymio: Disconnected");
    }

    // ========== MOTEURS ==========

    /**
     * Set motor speeds
     * @param left Left motor speed (-400 to 400)
     * @param right Right motor speed (-400 to 400)
     */
    //% blockId=thymio_set_motor_speeds
    //% block="set motors | left %left | right %right"
    //% left.min=-400 left.max=400 left.defl=200
    //% right.min=-400 right.max=400 right.defl=200
    //% weight=100
    //% group="Motors"
    export function setMotorSpeeds(left: number, right: number): void {
        left = clamp(left, VMIN, VMAX);
        right = clamp(right, VMIN, VMAX);
        
        serial.writeLine("Thymio: Motors L=" + left + " R=" + right);
        
        // Envoyer la commande au robot (à implémenter côté WebSocket)
        sendCommand("motor.target", [left, right]);
    }

    /**
     * Move forward
     * @param speed Speed (0 to 400)
     */
    //% blockId=thymio_move_forward
    //% block="move forward | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=95
    //% group="Motors"
    export function moveForward(speed: number): void {
        speed = clamp(speed, 0, VMAX);
        setMotorSpeeds(speed, speed);
    }

    /**
     * Move backward
     * @param speed Speed (0 to 400)
     */
    //% blockId=thymio_move_backward
    //% block="move backward | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=90
    //% group="Motors"
    export function moveBackward(speed: number): void {
        speed = clamp(speed, 0, VMAX);
        setMotorSpeeds(-speed, -speed);
    }

    /**
     * Turn left
     * @param speed Speed (0 to 400)
     */
    //% blockId=thymio_turn_left
    //% block="turn left | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=85
    //% group="Motors"
    export function turnLeft(speed: number): void {
        speed = clamp(speed, 0, VMAX);
        setMotorSpeeds(-speed, speed);
    }

    /**
     * Turn right
     * @param speed Speed (0 to 400)
     */
    //% blockId=thymio_turn_right
    //% block="turn right | speed %speed"
    //% speed.min=0 speed.max=400 speed.defl=200
    //% weight=80
    //% group="Motors"
    export function turnRight(speed: number): void {
        speed = clamp(speed, 0, VMAX);
        setMotorSpeeds(speed, -speed);
    }

    /**
     * Stop motors
     */
    //% blockId=thymio_stop_motors
    //% block="stop motors"
    //% weight=75
    //% group="Motors"
    export function stopMotors(): void {
        setMotorSpeeds(0, 0);
    }

    // ========== LEDs ==========

    /**
     * Set top LED color
     * @param red Red intensity (0-32)
     * @param green Green intensity (0-32)
     * @param blue Blue intensity (0-32)
     */
    //% blockId=thymio_set_top_led
    //% block="set top LED | R %red | G %green | B %blue"
    //% red.min=0 red.max=32 red.defl=32
    //% green.min=0 green.max=32 green.defl=0
    //% blue.min=0 blue.max=32 blue.defl=0
    //% weight=100
    //% group="LEDs"
    export function setTopLed(red: number, green: number, blue: number): void {
        ledsTop = [
            clamp(red, LMIN, LMAX),
            clamp(green, LMIN, LMAX),
            clamp(blue, LMIN, LMAX)
        ];
        
        sendCommand("leds.top", ledsTop);
        serial.writeLine("Thymio: Top LED RGB=" + red + "," + green + "," + blue);
    }

    /**
     * Set bottom LED color
     * @param red Red intensity (0-32)
     * @param green Green intensity (0-32)
     * @param blue Blue intensity (0-32)
     */
    //% blockId=thymio_set_bottom_led
    //% block="set bottom LED | R %red | G %green | B %blue"
    //% red.min=0 red.max=32 red.defl=0
    //% green.min=0 green.max=32 green.defl=32
    //% blue.min=0 blue.max=32 blue.defl=0
    //% weight=95
    //% group="LEDs"
    export function setBottomLed(red: number, green: number, blue: number): void {
        ledsBottom = [
            clamp(red, LMIN, LMAX),
            clamp(green, LMIN, LMAX),
            clamp(blue, LMIN, LMAX)
        ];
        
        sendCommand("leds.bottom.left", ledsBottom);
        sendCommand("leds.bottom.right", ledsBottom);
        serial.writeLine("Thymio: Bottom LED RGB=" + red + "," + green + "," + blue);
    }

    /**
     * Set all LEDs off
     */
    //% blockId=thymio_leds_off
    //% block="turn off all LEDs"
    //% weight=90
    //% group="LEDs"
    export function ledsOff(): void {
        setTopLed(0, 0, 0);
        setBottomLed(0, 0, 0);
        setCircleLeds(0, 0, 0, 0, 0, 0, 0, 0);
    }

    /**
     * Set circle LEDs (8 LEDs around Thymio)
     */
    //% blockId=thymio_set_circle_leds
    //% block="set circle LEDs | %l0 %l1 %l2 %l3 %l4 %l5 %l6 %l7"
    //% l0.min=0 l0.max=32 l0.defl=32
    //% l1.min=0 l1.max=32 l1.defl=0
    //% l2.min=0 l2.max=32 l2.defl=0
    //% l3.min=0 l3.max=32 l3.defl=0
    //% l4.min=0 l4.max=32 l4.defl=0
    //% l5.min=0 l5.max=32 l5.defl=0
    //% l6.min=0 l6.max=32 l6.defl=0
    //% l7.min=0 l7.max=32 l7.defl=0
    //% weight=85
    //% group="LEDs"
    //% advanced=true
    export function setCircleLeds(l0: number, l1: number, l2: number, l3: number, 
                                  l4: number, l5: number, l6: number, l7: number): void {
        ledsCircle = [
            clamp(l0, LMIN, LMAX), clamp(l1, LMIN, LMAX),
            clamp(l2, LMIN, LMAX), clamp(l3, LMIN, LMAX),
            clamp(l4, LMIN, LMAX), clamp(l5, LMIN, LMAX),
            clamp(l6, LMIN, LMAX), clamp(l7, LMIN, LMAX)
        ];
        
        sendCommand("leds.circle", ledsCircle);
    }

    // ========== CAPTEURS ==========

    /**
     * Read proximity sensor value
     * @param sensor Sensor position (0-6: 0=left, 1=front-left, 2=center, 3=front-right, 4=right, 5=back-left, 6=back-right)
     */
    //% blockId=thymio_read_proximity
    //% block="proximity sensor %sensor"
    //% sensor.min=0 sensor.max=6 sensor.defl=2
    //% weight=100
    //% group="Sensors"
    export function readProximity(sensor: number): number {
        sensor = clamp(sensor, 0, 6);
        const key = "prox.horizontal." + sensor;
        return cachedValues[key] || 0;
    }

    /**
     * Read ground sensor value
     * @param sensor Sensor position (0=left, 1=right)
     */
    //% blockId=thymio_read_ground
    //% block="ground sensor %sensor"
    //% sensor.min=0 sensor.max=1 sensor.defl=0
    //% weight=95
    //% group="Sensors"
    export function readGround(sensor: number): number {
        sensor = clamp(sensor, 0, 1);
        const key = "prox.ground.delta." + sensor;
        return cachedValues[key] || 0;
    }

    /**
     * Check if center button is pressed
     */
    //% blockId=thymio_button_center
    //% block="center button pressed?"
    //% weight=90
    //% group="Events"
    export function buttonCenterPressed(): boolean {
        return buttonCenter;
    }

    /**
     * Check if forward button is pressed
     */
    //% blockId=thymio_button_forward
    //% block="forward button pressed?"
    //% weight=85
    //% group="Events"
    export function buttonForwardPressed(): boolean {
        return buttonForward;
    }

    /**
     * Check if backward button is pressed
     */
    //% blockId=thymio_button_backward
    //% block="backward button pressed?"
    //% weight=80
    //% group="Events"
    export function buttonBackwardPressed(): boolean {
        return buttonBackward;
    }

    /**
     * Check if left button is pressed
     */
    //% blockId=thymio_button_left
    //% block="left button pressed?"
    //% weight=75
    //% group="Events"
    export function buttonLeftPressed(): boolean {
        return buttonLeft;
    }

    /**
     * Check if right button is pressed
     */
    //% blockId=thymio_button_right
    //% block="right button pressed?"
    //% weight=70
    //% group="Events"
    export function buttonRightPressed(): boolean {
        return buttonRight;
    }

    /**
     * Check if robot was tapped
     */
    //% blockId=thymio_tap_detected
    //% block="tap detected?"
    //% weight=65
    //% group="Events"
    export function tapDetected(): boolean {
        const result = tap;
        tap = false; // Reset après lecture
        return result;
    }

    /**
     * Check if noise was detected
     */
    //% blockId=thymio_noise_detected
    //% block="noise detected?"
    //% weight=60
    //% group="Events"
    export function noiseDetected(): boolean {
        const result = noise;
        noise = false; // Reset après lecture
        return result;
    }

    // ========== COMMUNICATION ==========

    /**
     * Send command to Thymio (internal function)
     */
    function sendCommand(variable: string, values: number[]): void {
        if (!connected) {
            serial.writeLine("Thymio: Not connected");
            return;
        }
        
        // Format: variable=value1,value2,...
        let cmd = variable + "=" + values.join(",");
        serial.writeLine("Thymio CMD: " + cmd);
        
        // Note: L'envoi réel via WebSocket doit être implémenté côté navigateur
        // Cette fonction envoie juste via serial pour le debug
    }

    /**
     * Update sensor value in cache (called by WebSocket handler)
     */
    //% advanced=true
    export function updateSensorValue(key: string, value: number): void {
        cachedValues[key] = value;
    }

    /**
     * Update button state (called by WebSocket handler)
     */
    //% advanced=true
    export function updateButtonState(button: string, pressed: boolean): void {
        switch (button) {
            case "center":
                buttonCenter = pressed;
                break;
            case "forward":
                buttonForward = pressed;
                break;
            case "backward":
                buttonBackward = pressed;
                break;
            case "left":
                buttonLeft = pressed;
                break;
            case "right":
                buttonRight = pressed;
                break;
        }
    }

    /**
     * Update event state (called by WebSocket handler)
     */
    //% advanced=true
    export function updateEvent(event: string): void {
        switch (event) {
            case "tap":
                tap = true;
                break;
            case "noise":
                noise = true;
                break;
        }
    }

    // ========== INITIALISATION ==========

    /**
     * Initialize Thymio extension
     */
    function init(): void {
        serial.writeLine("Thymio: Extension initialized");
        serial.writeLine("Thymio: Ready to connect");
    }

    // Auto-initialisation
    init();
}

