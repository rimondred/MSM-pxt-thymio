# 📘 Guide d'Intégration Thymio pour MakeCode

## Vue d'ensemble

Ce guide explique comment intégrer complètement l'extension Thymio dans MakeCode micro:bit pour permettre la communication avec le robot Thymio II.

## Fichiers Créés

```
makecode/pxt-microbit/libs/thymio/
├── pxt.json                    # Configuration de l'extension
├── thymio.ts                   # Code principal TypeScript
├── enums.d.ts                  # Énumérations TypeScript
├── README.md                   # Documentation utilisateur
├── test.ts                     # Tests
├── thymio-bridge.js            # Bridge WebSocket (à intégrer)
├── icon.png                    # Icône de l'extension
└── INTEGRATION_GUIDE.md        # Ce fichier
```

## Étapes d'Intégration

### Étape 1 : Enregistrer l'Extension dans MakeCode

Modifier le fichier `pxtarget.json` pour inclure l'extension Thymio :

```json
{
  "bundleddirs": ["libs/core", "libs/radio", "libs/thymio"]
}
```

### Étape 2 : Ajouter le Script WebSocket

Le fichier `thymio-bridge.js` doit être chargé dans la page HTML de l'éditeur MakeCode.

**Emplacement suggéré** : `webapp/public/index.html`

```html
<!DOCTYPE html>
<html>
  <head>
    ...
    <!-- Charger la bibliothèque Thymio API -->
    <script src="https://cdn.jsdelivr.net/npm/@mobsya-association/thymio-api@latest/dist/thymio.umd.js"></script>

    <!-- Charger le bridge Thymio -->
    <script src="/libs/thymio/thymio-bridge.js"></script>
  </head>
  <body>
    ...
  </body>
</html>
```

### Étape 3 : Compiler l'Extension

```bash
cd makecode/pxt-microbit
pxt build --localbuild
```

### Étape 4 : Tester l'Extension

1. Lancer le serveur MakeCode :

   ```bash
   pxt serve
   ```

2. Ouvrir le navigateur sur `http://localhost:3232`

3. Créer un nouveau projet

4. Dans la catégorie "Extensions", l'extension "Thymio" devrait apparaître

5. Ajouter des blocs Thymio au programme

## Communication MakeCode ↔ WebSocket

### De MakeCode vers Thymio

Quand un bloc Thymio est exécuté dans MakeCode :

1. **TypeScript** : `thymio.moveForward(200)`
2. **Génère** : `serial.writeLine("Thymio CMD: motor.target=200,200")`
3. **Bridge JS** : Intercepte la ligne serial
4. **Parse** : Extrait `motor.target` et `[200, 200]`
5. **WebSocket** : Envoie au TDM
6. **TDM** : Transmet au robot

### De Thymio vers MakeCode

Quand un capteur change sur le robot :

1. **Robot** : Capteur de proximité détecte un obstacle
2. **TDM** : Reçoit la valeur du capteur
3. **WebSocket** : Envoie à l'extension
4. **Bridge JS** : Reçoit `{prox.horizontal.2: 1500}`
5. **PostMessage** : Envoie à MakeCode
6. **TypeScript** : `thymio.readProximity(2)` retourne `1500`

## Implémentation Détaillée du Bridge

### 1. Interception des Commandes Serial

```javascript
// Intercepter les écritures serial de MakeCode
const originalSerial = window.serial;
window.serial = {
  ...originalSerial,
  writeLine: function (line) {
    // Vérifier si c'est une commande Thymio
    if (line.startsWith("Thymio CMD: ")) {
      const cmd = line.substring(12); // Retirer "Thymio CMD: "
      parseAndSendCommand(cmd);
    } else {
      // Appeler la fonction originale
      originalSerial.writeLine(line);
    }
  },
};
```

### 2. Parsing des Commandes

```javascript
function parseAndSendCommand(cmd) {
  // Format: "variable=value1,value2,..."
  const parts = cmd.split("=");
  if (parts.length !== 2) return;

  const variable = parts[0].trim();
  const values = parts[1].split(",").map((v) => parseFloat(v.trim()));

  sendCommandToThymio(variable, values);
}
```

### 3. Envoi au Robot

```javascript
function sendCommandToThymio(variable, values) {
  if (!thymioNode) {
    console.warn("[Thymio Bridge] Node not ready");
    return;
  }

  const vars = {};
  vars[variable] = values;

  thymioNode.setVariables(vars).catch((err) => {
    console.error("[Thymio Bridge] Error:", err);
  });
}
```

### 4. Réception des Données Capteurs

```javascript
node.onVariablesChanged = (variables) => {
  for (const [name, value] of Object.entries(variables)) {
    // Mettre à jour le cache dans MakeCode
    updateMakeCodeVariable(name, value);
  }
};

function updateMakeCodeVariable(name, value) {
  // Envoyer via postMessage
  window.postMessage(
    {
      type: "thymio-sensor-update",
      sensor: name,
      value: value,
    },
    "*"
  );
}
```

## Configuration du TDM

### Installation

1. Télécharger Thymio Suite depuis https://www.thymio.org/
2. Installer Thymio Suite (inclut TDM)
3. Connecter le robot Thymio II (USB ou Bluetooth)
4. Lancer TDM

### Vérification

```bash
# Vérifier que TDM écoute sur le port WebSocket
netstat -an | grep 8597

# Devrait afficher :
# tcp4  0  0  127.0.0.1.8597  *.*  LISTEN
```

### Test de Connexion

Ouvrir la console du navigateur et tester :

```javascript
// Tester la connexion WebSocket
const ws = new WebSocket("ws://127.0.0.1:8597");

ws.onopen = () => console.log("✅ TDM connected");
ws.onerror = (err) => console.error("❌ TDM error:", err);
ws.onclose = () => console.log("TDM disconnected");
```

## Utilisation dans MakeCode

### Exemple de Programme

```typescript
// 1. Connecter au Thymio
thymio.connect("ws://127.0.0.1:8597", "");

// 2. Vérifier la connexion
if (thymio.isConnected()) {
  basic.showIcon(IconNames.Yes);
} else {
  basic.showIcon(IconNames.No);
  basic.showString("NO THYMIO");
}

// 3. Programme simple : éviter les obstacles
basic.forever(function () {
  // Lire le capteur central
  let proximity = thymio.readProximity(2);

  // Si obstacle détecté
  if (proximity > 1500) {
    // S'arrêter
    thymio.stopMotors();
    // LED rouge
    thymio.setTopLed(32, 0, 0);
    // Reculer un peu
    thymio.moveBackward(200);
    basic.pause(500);
    // Tourner
    thymio.turnRight(200);
    basic.pause(500);
  } else {
    // Avancer
    thymio.moveForward(200);
    // LED verte
    thymio.setTopLed(0, 32, 0);
  }

  basic.pause(100);
});
```

## Dépannage

### Problème : Extension non visible dans MakeCode

**Solution** :

1. Vérifier que `pxt.json` est correct
2. Rebuilder : `pxt build --localbuild`
3. Vider le cache du navigateur
4. Redémarrer le serveur : `pxt serve`

### Problème : Connexion WebSocket échoue

**Solution** :

1. Vérifier que TDM est lancé
2. Vérifier le port : `netstat -an | grep 8597`
3. Vérifier les logs de la console
4. Essayer de se connecter manuellement (voir test ci-dessus)

### Problème : Le robot ne répond pas

**Solution** :

1. Vérifier que le robot est connecté au TDM
2. Vérifier dans l'interface TDM que le robot est "ready"
3. Vérifier les logs dans la console
4. Recharger le programme AESL sur le robot

### Problème : Les capteurs ne se mettent pas à jour

**Solution** :

1. Vérifier que le programme AESL est chargé
2. Vérifier les événements dans la console
3. Vérifier que `node.onVariablesChanged` est bien appelé
4. Augmenter la fréquence d'envoi dans le programme AESL

## Limitations Connues

1. **WebSocket uniquement en local** : Le TDM n'accepte que les connexions depuis localhost par défaut
2. **Un seul robot à la fois** : L'extension se connecte au premier robot disponible
3. **Pas de simulation** : Le robot physique doit être connecté
4. **Latence** : La communication WebSocket peut introduire un délai (~50-100ms)

## Améliorations Futures

1. **Sélection de robot** : Permettre de choisir quel robot utiliser
2. **Simulation** : Ajouter un simulateur Thymio dans MakeCode
3. **Programmation visuelle** : Ajouter des blocs pour la programmation AESL
4. **Dashboard** : Interface de monitoring des capteurs en temps réel
5. **Multi-robot** : Support de plusieurs robots simultanément

## Références

- **Thymio API** : https://github.com/Mobsya/thymio-api
- **Extension Scratch originale** : `/scratch-vm/src/extensions/scratch3_thymio/`
- **Documentation TDM** : https://www.thymio.org/products/programming-with-thymio-suite/
- **MakeCode Extensions** : https://makecode.com/extensions

## Support

Pour toute question :

1. Vérifier les logs dans la console du navigateur
2. Vérifier que TDM est lancé et fonctionnel
3. Tester la connexion WebSocket manuellement
4. Consulter la documentation Thymio officielle

---

**Créé pour MakeCode micro:bit - Octobre 2025**
