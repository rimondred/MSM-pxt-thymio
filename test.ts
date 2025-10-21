/**
 * Tests for Thymio extension
 */

// Test de connexion
thymio.connect("ws://127.0.0.1:8597", "")

// Vérifier que la connexion est établie
if (thymio.isConnected()) {
    basic.showIcon(IconNames.Yes)
} else {
    basic.showIcon(IconNames.No)
}

basic.pause(1000)

// Test des moteurs
basic.showString("MOTORS")

// Avancer
thymio.moveForward(200)
basic.pause(2000)

// Reculer
thymio.moveBackward(200)
basic.pause(2000)

// Tourner à gauche
thymio.turnLeft(150)
basic.pause(1000)

// Tourner à droite
thymio.turnRight(150)
basic.pause(1000)

// Stop
thymio.stopMotors()

// Test des LEDs
basic.showString("LEDS")

// LED rouge
thymio.setTopLed(32, 0, 0)
basic.pause(1000)

// LED verte
thymio.setTopLed(0, 32, 0)
basic.pause(1000)

// LED bleue
thymio.setTopLed(0, 0, 32)
basic.pause(1000)

// Éteindre
thymio.ledsOff()

// Test des capteurs
basic.showString("SENSORS")

basic.forever(function () {
    // Lire le capteur central
    let proximity = thymio.readProximity(2)
    
    // Afficher sur les LEDs du micro:bit
    if (proximity > 2000) {
        basic.showIcon(IconNames.Sad)
        thymio.stopMotors()
    } else if (proximity > 1000) {
        basic.showIcon(IconNames.Confused)
        thymio.moveForward(100)
    } else {
        basic.showIcon(IconNames.Happy)
        thymio.moveForward(200)
    }
    
    basic.pause(100)
})

