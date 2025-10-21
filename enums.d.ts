/**
 * Thymio enumerations
 */

declare namespace thymio {
    /**
     * Thymio proximity sensors
     */
    enum ProximitySensor {
        //% block="left"
        Left = 0,
        //% block="front left"
        FrontLeft = 1,
        //% block="center"
        Center = 2,
        //% block="front right"
        FrontRight = 3,
        //% block="right"
        Right = 4,
        //% block="back left"
        BackLeft = 5,
        //% block="back right"
        BackRight = 6
    }

    /**
     * Thymio ground sensors
     */
    enum GroundSensor {
        //% block="left"
        Left = 0,
        //% block="right"
        Right = 1
    }

    /**
     * Thymio buttons
     */
    enum Button {
        //% block="center"
        Center = 0,
        //% block="forward"
        Forward = 1,
        //% block="backward"
        Backward = 2,
        //% block="left"
        Left = 3,
        //% block="right"
        Right = 4
    }

    /**
     * Thymio LED colors (predefined)
     */
    enum LEDColor {
        //% block="red"
        Red = 0,
        //% block="green"
        Green = 1,
        //% block="blue"
        Blue = 2,
        //% block="yellow"
        Yellow = 3,
        //% block="cyan"
        Cyan = 4,
        //% block="magenta"
        Magenta = 5,
        //% block="white"
        White = 6,
        //% block="off"
        Off = 7
    }
}

