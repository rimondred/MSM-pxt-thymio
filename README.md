# Thymio Extension for MakeCode micro:bit

Extension pour contrôler le robot Thymio II depuis MakeCode micro:bit via une connexion WebSocket.

## Description

Cette extension permet de programmer et contrôler un robot **Thymio II** directement depuis MakeCode micro:bit. Elle a été adaptée de l'extension Scratch 3.0 originale créée par Pollen Robotics.

## Fonctionnalités

### 🚗 Moteurs

- Contrôle de la vitesse des moteurs gauche et droit
- Mouvements prédéfinis : avancer, reculer, tourner à gauche/droite
- Arrêt des moteurs

### 💡 LEDs

- LED du dessus (RGB)
- LEDs du dessous (RGB)
- LEDs circulaires (8 LEDs autour du robot)
- Extinction de toutes les LEDs

### 📡 Capteurs

- 7 capteurs de proximité (avant, arrière, côtés)
- 2 capteurs de sol
- 5 boutons (centre, avant, arrière, gauche, droite)
- Détection de tapement (accéléromètre)
- Détection de bruit (microphone)

### 🔌 Connexion

- Connexion via WebSocket (par défaut: `ws://127.0.0.1:8597`)
- Support du mot de passe optionnel
- Vérification de l'état de connexion

## Installation

### 1. Ajouter l'extension dans MakeCode

Dans MakeCode micro:bit :

1. Cliquer sur "Extensions"
2. Rechercher "thymio" ou entrer l'URL du dépôt
3. L'extension s'ajoutera à votre projet

### 2. Prérequis

Pour utiliser cette extension, vous aurez besoin de :

1. **Un robot Thymio II**
2. **Thymio Device Manager (TDM)** installé et en cours d'exécution
   - Télécharger depuis: https://www.thymio.org/
   - Lancer TDM avant de programmer le robot
3. **Une connexion WebSocket** entre le navigateur et TDM (port 8597 par défaut)

## Utilisation

### Exemple 1 : Contrôle de base

```typescript
// Se connecter au Thymio
thymio.connect("ws://127.0.0.1:8597", "");

// Avancer pendant 2 secondes
thymio.moveForward(200);
basic.pause(2000);

// Tourner à droite
thymio.turnRight(150);
basic.pause(1000);

// S'arrêter
thymio.stopMotors();
```

### Exemple 2 : LEDs

```typescript
// LED du dessus en rouge
thymio.setTopLed(32, 0, 0);

// LED du dessous en vert
thymio.setBottomLed(0, 32, 0);

basic.pause(2000);

// Éteindre toutes les LEDs
thymio.ledsOff();
```

### Exemple 3 : Capteurs

```typescript
// Lire le capteur de proximité central
let distance = thymio.readProximity(2);

// Si un obstacle est proche (distance > 1000)
if (distance > 1000) {
  // S'arrêter
  thymio.stopMotors();
  // LED rouge
  thymio.setTopLed(32, 0, 0);
} else {
  // Avancer
  thymio.moveForward(200);
  // LED verte
  thymio.setTopLed(0, 32, 0);
}
```

### Exemple 4 : Boutons

```typescript
basic.forever(function () {
  // Bouton avant : avancer
  if (thymio.buttonForwardPressed()) {
    thymio.moveForward(200);
  }
  // Bouton arrière : reculer
  else if (thymio.buttonBackwardPressed()) {
    thymio.moveBackward(200);
  }
  // Bouton centre : stop
  else if (thymio.buttonCenterPressed()) {
    thymio.stopMotors();
  }
});
```

## API Reference

### Connexion

```typescript
// Connecter au Thymio
thymio.connect(url?: string, password?: string): void

// Vérifier la connexion
thymio.isConnected(): boolean

// Déconnecter
thymio.disconnect(): void
```

### Moteurs

```typescript
// Vitesse des moteurs (-400 à 400)
thymio.setMotorSpeeds(left: number, right: number): void

// Mouvements prédéfinis
thymio.moveForward(speed: number): void
thymio.moveBackward(speed: number): void
thymio.turnLeft(speed: number): void
thymio.turnRight(speed: number): void
thymio.stopMotors(): void
```

### LEDs

```typescript
// LED du dessus (RGB: 0-32)
thymio.setTopLed(red: number, green: number, blue: number): void

// LED du dessous (RGB: 0-32)
thymio.setBottomLed(red: number, green: number, blue: number): void

// LEDs circulaires (8 LEDs: 0-32)
thymio.setCircleLeds(l0: number, l1: number, l2: number, l3: number,
                      l4: number, l5: number, l6: number, l7: number): void

// Éteindre toutes les LEDs
thymio.ledsOff(): void
```

### Capteurs

```typescript
// Proximité (sensor: 0-6)
// 0=gauche, 1=avant-gauche, 2=centre, 3=avant-droite, 4=droite, 5=arrière-gauche, 6=arrière-droite
thymio.readProximity(sensor: number): number

// Sol (sensor: 0=gauche, 1=droite)
thymio.readGround(sensor: number): number
```

### Événements

```typescript
// Boutons
thymio.buttonCenterPressed(): boolean
thymio.buttonForwardPressed(): boolean
thymio.buttonBackwardPressed(): boolean
thymio.buttonLeftPressed(): boolean
thymio.buttonRightPressed(): boolean

// Événements
thymio.tapDetected(): boolean
thymio.noiseDetected(): boolean
```

## Architecture

### Communication

L'extension utilise le protocole suivant :

1. **MakeCode** (TypeScript) → Commandes vers Thymio
2. **WebSocket** (port 8597) → Thymio Device Manager (TDM)
3. **TDM** → Robot Thymio II (USB/Bluetooth)

Les commandes sont envoyées via `serial.writeLine()` dans MakeCode, qui doivent être interceptées et transmises au TDM via WebSocket dans le navigateur.

### Implémentation du WebSocket

⚠️ **Note importante** : La communication WebSocket réelle doit être implémentée côté navigateur (JavaScript). Cette extension TypeScript fournit l'API MakeCode, mais vous devrez ajouter un script dans la page HTML pour gérer :

1. La connexion WebSocket au TDM
2. L'envoi des commandes au robot
3. La réception des données des capteurs
4. La mise à jour de l'état dans MakeCode

Voir le fichier original `scratch3_thymio/index.js` pour la référence d'implémentation.

## Limitations

- La connexion WebSocket nécessite que le TDM soit en cours d'exécution
- Le robot doit être connecté au TDM (USB ou Bluetooth)
- Les capteurs sont mis à jour de manière asynchrone
- Les valeurs des capteurs sont cachées localement

## Développement

### Structure des fichiers

```
thymio/
├── pxt.json          # Configuration de l'extension
├── thymio.ts         # Code principal (API TypeScript)
├── enums.d.ts        # Énumérations
├── README.md         # Documentation
└── test.ts           # Tests (optionnel)
```

### Build

```bash
cd makecode/pxt-microbit
pxt build --localbuild
```

## Licence

LGPL-3.0

Adapté de l'extension Scratch 3.0 Thymio créée par Pollen Robotics.

## Références

- Site officiel Thymio: https://www.thymio.org/
- Thymio API: https://github.com/Mobsya/thymio-api
- Extension Scratch 3.0 originale: Voir `scratch-vm/src/extensions/scratch3_thymio/`
- MakeCode: https://makecode.microbit.org/

## Support

Pour toute question ou problème :

1. Vérifier que le TDM est bien lancé
2. Vérifier la connexion WebSocket (console du navigateur)
3. Vérifier que le robot est bien connecté au TDM
4. Consulter les logs dans la console série

---

**Créé pour MakeCode micro:bit - Octobre 2025**
