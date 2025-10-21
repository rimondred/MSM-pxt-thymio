# 🔌 Intégration WebSocket pour Thymio dans MakeCode

## Vue d'ensemble

Pour que l'extension Thymio fonctionne dans MakeCode, vous devez implémenter une couche de communication WebSocket dans le navigateur qui fait le pont entre MakeCode et le Thymio Device Manager (TDM).

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    MAKECODE (Browser)                       │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  TypeScript Extension (thymio.ts)                     │  │
│  │  - API Blocks pour l'utilisateur                      │  │
│  │  - Génère des commandes serial                        │  │
│  └─────────────────────┬─────────────────────────────────┘  │
│                        │                                     │
│                        ▼                                     │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  JavaScript Bridge (à créer)                          │  │
│  │  - Intercepte les commandes serial                    │  │
│  │  - Convertit en messages WebSocket                    │  │
│  │  - Gère la connexion au TDM                           │  │
│  └─────────────────────┬─────────────────────────────────┘  │
└────────────────────────┼─────────────────────────────────────┘
                         │
                         ▼ WebSocket (ws://127.0.0.1:8597)
┌─────────────────────────────────────────────────────────────┐
│          Thymio Device Manager (TDM)                        │
│  - Gère la connexion avec le robot                          │
│  - Reçoit les commandes                                     │
│  - Envoie les données des capteurs                          │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼ USB/Bluetooth
┌─────────────────────────────────────────────────────────────┐
│                  Thymio II Robot                            │
└─────────────────────────────────────────────────────────────┘
```

## Implémentation du JavaScript Bridge

### Option 1 : Modification de l'éditeur MakeCode

Créer un fichier `thymio-bridge.js` à ajouter dans le template HTML de MakeCode :

```javascript
/**
 * Thymio WebSocket Bridge for MakeCode
 */

(function() {
    'use strict';
    
    // Configuration
    const TDM_URL = 'ws://127.0.0.1:8597';
    let ws = null;
    let thymioNode = null;
    let connected = false;
    
    // Initialiser la connexion WebSocket
    function initThymioConnection() {
        console.log('[Thymio Bridge] Initialisation...');
        
        try {
            // Utiliser la bibliothèque @mobsya-association/thymio-api
            // (À charger via CDN ou npm)
            const thymioApi = require('@mobsya-association/thymio-api');
            
            ws = thymioApi.createClient(TDM_URL, '');
            
            ws.onNodesChanged = (nodes) => {
                for (const node of nodes) {
                    if (thymioNode === null && node.status === thymioApi.NodeStatus.available) {
                        // Verrouiller le premier noeud disponible
                        node.lock().then(() => {
                            console.log('[Thymio Bridge] Node locked:', node.id);
                            thymioNode = node;
                            connected = true;
                            
                            // Charger le programme AESL
                            loadAESLProgram(node);
                            
                            // Écouter les événements
                            setupEventListeners(node);
                        });
                    } else if (node.status === thymioApi.NodeStatus.ready) {
                        console.log('[Thymio Bridge] Node ready:', node.id);
                    }
                }
            };
            
            ws.onClose = () => {
                console.log('[Thymio Bridge] Connection closed');
                connected = false;
                thymioNode = null;
            };
            
        } catch (error) {
            console.error('[Thymio Bridge] Erreur de connexion:', error);
        }
    }
    
    // Charger le programme AESL sur le robot
    function loadAESLProgram(node) {
        // Programme AESL de base (adapté de scratch3_thymio)
        const aeslProgram = `
            var send_interval = 100
            
            # Événements pour les boutons
            onevent button.center
                if button.center == 1 then
                    emit B_center
                end
            
            onevent button.forward
                if button.forward == 1 then
                    emit B_forward
                end
            
            onevent button.backward
                if button.backward == 1 then
                    emit B_backward
                end
            
            onevent button.left
                if button.left == 1 then
                    emit B_left
                end
            
            onevent button.right
                if button.right == 1 then
                    emit B_right
                end
            
            # Événements pour les capteurs
            onevent tap
                emit Acc_tap
            
            # Timer pour envoyer les données des capteurs
            timer.period[0] = send_interval
            onevent timer0
                emit V_send
        `;
        
        node.sendAsebaProgram(aeslProgram);
        console.log('[Thymio Bridge] AESL program loaded');
    }
    
    // Configurer les listeners d'événements
    function setupEventListeners(node) {
        node.onEvents = (events) => {
            if (events) {
                events.forEach((_, evt) => {
                    console.log('[Thymio Bridge] Event:', evt);
                    
                    // Notifier MakeCode des événements
                    switch (evt) {
                        case 'Acc_tap':
                            notifyMakeCode('thymio.tap');
                            break;
                        case 'A_noise_detect':
                            notifyMakeCode('thymio.noise');
                            break;
                        case 'B_center':
                            notifyMakeCode('thymio.button.center');
                            break;
                        case 'B_forward':
                            notifyMakeCode('thymio.button.forward');
                            break;
                        case 'B_backward':
                            notifyMakeCode('thymio.button.backward');
                            break;
                        case 'B_left':
                            notifyMakeCode('thymio.button.left');
                            break;
                        case 'B_right':
                            notifyMakeCode('thymio.button.right');
                            break;
                    }
                });
            }
        };
        
        node.onVariablesChanged = (variables) => {
            // Mettre à jour les valeurs des capteurs
            for (const [name, value] of Object.entries(variables)) {
                if (name.startsWith('prox.')) {
                    notifyMakeCode('thymio.sensor.' + name, value);
                }
            }
        };
    }
    
    // Envoyer une commande au robot
    function sendCommandToThymio(variable, values) {
        if (!connected || !thymioNode) {
            console.warn('[Thymio Bridge] Not connected');
            return;
        }
        
        console.log('[Thymio Bridge] Send:', variable, values);
        
        // Créer un objet de variables
        const vars = {};
        vars[variable] = values;
        
        // Envoyer au robot
        thymioNode.setVariables(vars).catch(err => {
            console.error('[Thymio Bridge] Error sending command:', err);
        });
    }
    
    // Notifier MakeCode d'un événement ou d'une donnée
    function notifyMakeCode(event, data) {
        // Envoyer un message au runtime MakeCode
        if (window.parent) {
            window.parent.postMessage({
                type: 'thymio-event',
                event: event,
                data: data
            }, '*');
        }
    }
    
    // Intercepter les messages de MakeCode
    window.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'thymio-command') {
            const { variable, values } = event.data;
            sendCommandToThymio(variable, values);
        }
    });
    
    // Initialiser au chargement de la page
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initThymioConnection);
    } else {
        initThymioConnection();
    }
    
    // Exposer globalement pour le debugging
    window.ThymioBridge = {
        isConnected: () => connected,
        sendCommand: sendCommandToThymio,
        disconnect: () => {
            if (ws) ws.close();
        }
    };
    
    console.log('[Thymio Bridge] Loaded');
})();

