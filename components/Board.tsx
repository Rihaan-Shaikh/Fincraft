import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Modal, Alert, ScrollView, Animated, Easing } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av'; // Ready for real assets
import { BOARD_DATA } from '../game/board';
import { Tile } from './Tile';
import { Tile as TileType } from '../game/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BOARD_SIZE = SCREEN_WIDTH > 600 ? 500 : SCREEN_WIDTH - 20;
const TILE_SIZE = BOARD_SIZE / 11;

type MiniGameType = 'GENERIC' | 'UPI' | 'KYC' | 'QUIZ' | 'PHISHING' | 'PLAN_SELECT' | 'TAPPER' | 'VIDEO' | 'SLIDER' | 'MARKET_ROLL' | 'DRAG_DROP' | 'PIN_ATM' | 'CHANCE' | 'COMMUNITY';

interface PlayerState {
    id: number;
    name: string;
    pos: number;
    money: number;
    color: string;
    stats: {
        knowledge: number;
        creditScore: number;
        experience: number;
        hasInsurance: boolean;
    };
}

export default function Board() {
    // Multiplayer State
    const [players, setPlayers] = useState<PlayerState[]>([
        { id: 0, name: 'Player 1', pos: 0, money: 5000, color: '#ef4444', stats: { knowledge: 0, creditScore: 650, experience: 0, hasInsurance: false } },
        { id: 1, name: 'Player 2', pos: 0, money: 5000, color: '#3b82f6', stats: { knowledge: 0, creditScore: 650, experience: 0, hasInsurance: false } }
    ]);
    const [turn, setTurn] = useState(0); // Index of current player
    const activePlayer = players[turn];

    const [dice, setDice] = useState([1, 1]);
    const [isRolling, setIsRolling] = useState(false);
    const [isMoving, setIsMoving] = useState(false); // Lock for movement animation
    const [showCard, setShowCard] = useState(false);
    const [currentTile, setCurrentTile] = useState<TileType>(BOARD_DATA[0]);

    // Mini-Game State
    const [miniGameType, setMiniGameType] = useState<MiniGameType>('GENERIC');
    const [miniGameInput, setMiniGameInput] = useState("");
    const [tapCount, setTapCount] = useState(0);
    const [progress, setProgress] = useState(0);

    // Animations
    const cardAnim = useRef(new Animated.Value(0)).current;
    const diceAnim = useRef(new Animated.Value(0)).current;

    // Audio Helper
    const speak = (text: string) => {
        Speech.stop();
        Speech.speak(text, { pitch: 1.0, rate: 0.9 });
    };

    const getPlayerCoordinates = (pos: number) => {
        if (pos >= 0 && pos <= 10) return { left: (10 - pos) * TILE_SIZE, top: 10 * TILE_SIZE };
        if (pos >= 11 && pos <= 19) return { left: 0, top: (10 - (pos - 10)) * TILE_SIZE };
        if (pos >= 20 && pos <= 30) return { left: (pos - 20) * TILE_SIZE, top: 0 };
        if (pos >= 31 && pos <= 39) return { left: 10 * TILE_SIZE, top: (pos - 30) * TILE_SIZE };
        return { left: 0, top: 0 };
    };

    const handleRollDice = () => {
        if (isRolling || isMoving) return;
        setIsRolling(true);
        speak(`${activePlayer.name}, rolling dice...`);

        // Dice Shake Animation
        Animated.loop(
            Animated.sequence([
                Animated.timing(diceAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
                Animated.timing(diceAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
                Animated.timing(diceAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
            ]),
            { iterations: 5 }
        ).start();

        let counter = 0;
        const interval = setInterval(() => {
            setDice([Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]);
            counter++;
            if (counter > 10) {
                clearInterval(interval);
                finishRoll();
            }
        }, 80);
    };

    const finishRoll = async () => {
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        setDice([d1, d2]);
        const totalMove = d1 + d2;
        const startPos = activePlayer.pos;
        const endPos = (startPos + totalMove) % 40;

        setIsRolling(false);
        setIsMoving(true);
        speak(`${totalMove}! Moving...`);

        // Hopping Animation
        let currentVisPos = startPos;
        for (let i = 0; i < totalMove; i++) {
            await new Promise(r => setTimeout(r, 200)); // Delay between hops
            currentVisPos = (currentVisPos + 1) % 40;

            // Update State Visually
            setPlayers(prev => {
                const newP = [...prev];
                newP[turn].pos = currentVisPos;

                // Apply GO Logic immediately if passing
                if (currentVisPos === 0) {
                    newP[turn].money += 500;
                    speak("Passed Go! Salary Collected.");
                }
                return newP;
            });
        }

        setIsMoving(false);
        const tile = BOARD_DATA[endPos];
        setCurrentTile(tile);
        determineMiniGame(tile);

        speak(`Landed on ${tile.name}`);

        // Card Pop Animation
        cardAnim.setValue(0);
        Animated.spring(cardAnim, {
            toValue: 1,
            friction: 5,
            tension: 40,
            useNativeDriver: true,
        }).start();

        setTimeout(() => setShowCard(true), 500);
    };

    const determineMiniGame = (tile: TileType) => {
        setMiniGameInput("");
        setTapCount(0);
        setProgress(0);

        const id = tile.id;
        if (tile.type === 'CHANCE' && id !== 36) { setMiniGameType('CHANCE'); return; }
        if (tile.type === 'COMMUNITY' && id !== 17) { setMiniGameType('COMMUNITY'); return; }
        if (id === 1 || id === 17) { setMiniGameType('KYC'); }
        else if (id === 6) { setMiniGameType('UPI'); }
        else if (id === 9) { setMiniGameType('PHISHING'); }
        else if (id === 5 || id === 25 || id === 38) { setMiniGameType('QUIZ'); }
        else if (id === 12) { setMiniGameType('PLAN_SELECT'); }
        else if (id === 13) { setMiniGameType('TAPPER'); }
        else if (id === 19) { setMiniGameType('MARKET_ROLL'); }
        else if (id === 20) { setMiniGameType('VIDEO'); }
        else if (id === 23) { setMiniGameType('SLIDER'); }
        else if (id === 27) { setMiniGameType('SLIDER'); }
        else if (id === 26) { setMiniGameType('DRAG_DROP'); }
        else if (id === 36) { setMiniGameType('MARKET_ROLL'); }
        else if (id === 32) { setMiniGameType('PIN_ATM'); }
        else { setMiniGameType('GENERIC'); }
    };

    const updateStats = (money: number, know: number, credit: number, exp: number, msg: string, insurance = false) => {
        // 1. Update Current Player Stats
        setPlayers(prev => {
            const newP = [...prev];
            const p = newP[turn];
            if (money !== 0) p.money += money;
            p.stats.knowledge += know;
            p.stats.creditScore += credit;
            p.stats.experience += exp;
            if (insurance) p.stats.hasInsurance = true;
            return newP;
        });

        // 2. Feedback & Turn Switch
        speak(msg);
        Alert.alert("Result", msg, [
            {
                text: "End Turn", onPress: () => {
                    setShowCard(false);
                    switchTurn();
                }
            }
        ]);
    };

    const switchTurn = () => {
        const nextTurn = (turn + 1) % players.length;
        setTurn(nextTurn);
        speak(`${players[nextTurn].name}'s Turn`);
    };

    const handleGenericAction = (actionStr: string) => {
        let m = 0, k = 0, c = 0, e = 0;
        let insurance = false;
        const extract = (s: string) => { const x = s.match(/₹(\d+)/); return x ? parseInt(x[1]) : 0; };

        const pMoney = activePlayer.money;

        if (currentTile.lesson?.includes("Credit")) c += 10;
        if (currentTile.lesson?.includes("Knowledge") || currentTile.lesson?.includes("scams")) k += 10;

        if (actionStr.includes("Pay") || actionStr.includes("Buy") || actionStr.includes("Invest") || actionStr.includes("Attend")) {
            let val = extract(actionStr);
            if (val === 0 && currentTile.price) val = currentTile.price;
            m = -val;
        } else if (actionStr.includes("Collect") || actionStr.includes("Gain") || actionStr.includes("Receive")) {
            m = extract(actionStr);
        }

        if (actionStr.includes("Bank Transfer")) m = 1100;
        if (actionStr.includes("Cash") && currentTile.id === 0) m = 1000;
        if (currentTile.id === 21 && actionStr.includes("Accept")) { m = 5000; c = -50; }
        if (currentTile.id === 21 && actionStr.includes("Reject")) { c = +10; }
        if (currentTile.id === 24 && actionStr.includes("Pay")) { insurance = true; }
        if (currentTile.id === 30) { m = -(pMoney * 0.2); }
        if (currentTile.id === 31) { m = -(pMoney * 0.1); }
        if (currentTile.id === 34) {
            if (pMoney > 20000 && activePlayer.stats.creditScore > 750) {
                updateStats(0, 0, 0, 0, `${activePlayer.name} BOUGHT A HOUSE! WINNER!`);
                return;
            } else {
                updateStats(0, 5, 0, 0, "Not enough funds/credit for House yet.");
                return;
            }
        }

        let msg = m !== 0 ? (m > 0 ? `Income +₹${Math.round(m)}` : `Expense -₹${Math.round(Math.abs(m))}`) : "Action Complete";
        updateStats(m, k, c, e, msg, insurance);
    };

    // --- RENDERERS (Same as before but using updateStats wrapper) ---
    const renderChanceCommunity = () => {
        const id = currentTile.id;
        if (id === 2) return (
            <View style={styles.actionContainer}>
                <Text style={styles.modalDescription}>You found hidden cash!</Text>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#f59e0b' }]} onPress={() => Math.random() > 0.5 ? updateStats(0, 0, 0, 0, "Theft! Lost the stash.") : updateStats(2000, 0, 0, 0, "Kept safe at home. Saved ₹2000.")}><Text style={styles.actionButtonText}>Keep at Home</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#10b981' }]} onPress={() => updateStats(2000, 10, 0, 0, "Deposited in Bank. +₹2000")}><Text style={styles.actionButtonText}>Deposit (Safe)</Text></TouchableOpacity>
            </View>
        );
        if (id === 7) return (
            <View style={styles.actionContainer}>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#3b82f6' }]} onPress={() => updateStats(-500, 0, 20, 0, "Lent ₹500. Social +20")}><Text style={styles.actionButtonText}>Lend ₹500</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#ef4444' }]} onPress={() => updateStats(0, 0, -5, 0, "Declined.")}><Text style={styles.actionButtonText}>Decline</Text></TouchableOpacity>
            </View>
        );
        if (id === 22) return (
            <View style={styles.actionContainer}>
                <Text style={{ color: '#fff', marginBottom: 10 }}>Checking Insurance...</Text>
                {activePlayer.stats.hasInsurance ? (<TouchableOpacity style={[styles.actionButton, { backgroundColor: '#10b981' }]} onPress={() => updateStats(0, 0, 0, 0, "Insurance Covered! Paid ₹0.")}><Text style={styles.actionButtonText}>CLAIM INSURANCE</Text></TouchableOpacity>) : (<TouchableOpacity style={[styles.actionButton, { backgroundColor: '#ef4444' }]} onPress={() => updateStats(-5000, 0, 0, 0, "No Insurance! Paid ₹5000.")}><Text style={styles.actionButtonText}>PAY ₹5000</Text></TouchableOpacity>)}
            </View>
        );
        if (id === 33) return (<TouchableOpacity style={[styles.actionButton, { backgroundColor: '#facc15' }]} onPress={() => updateStats(5000, 0, 0, 0, "Windfall! +₹5000.")}><Text style={[styles.actionButtonText, { color: '#000' }]}>COLLECT ₹5000</Text></TouchableOpacity>);
        return (<View style={styles.actionContainer}><Text style={[styles.modalDescription, { fontStyle: 'italic' }]}>"{currentTile.description}"</Text><TouchableOpacity style={styles.actionButton} onPress={() => updateStats(0, 10, 0, 0, "Knowledge +10")}><Text style={styles.actionButtonText}>GOT IT</Text></TouchableOpacity></View>);
    };

    const renderUPI = () => (
        <View style={styles.miniGameContainer}>
            <Text style={styles.gameTitle}>SET SECURE PIN</Text>
            <Text style={styles.pinText}>{'•'.repeat(miniGameInput.length)}{'_'.repeat(6 - miniGameInput.length)}</Text>
            <View style={styles.keypad}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => (<TouchableOpacity key={n} style={styles.key} onPress={() => setMiniGameInput(prev => prev.length < 6 ? prev + n : prev)}><Text style={styles.keyText}>{n}</Text></TouchableOpacity>))}
                <TouchableOpacity style={[styles.key, { backgroundColor: '#22c55e' }]} onPress={() => { if (miniGameInput === "123456" || miniGameInput === "000000") updateStats(-200, 0, 0, 0, "Weak PIN! Fined ₹200."); else updateStats(0, 20, 0, 0, "Secure PIN! +20 Know"); }}><MaterialCommunityIcons name="check" size={24} color="#fff" /></TouchableOpacity>
            </View>
        </View>
    );

    const renderGeneric = () => {
        const options = currentTile.description?.split('Choice:')[1]?.split(' OR ') || currentTile.description?.split(' OR ').map(o => o.replace(/Action:|Scenario:|Condition:/g, '').trim()) || [];
        const clean = (s: string) => s?.trim().substring(0, 50);
        return (
            <View style={styles.actionContainer}>
                {options.length >= 2 ? (
                    <>
                        <TouchableOpacity style={[styles.actionButton, styles.optionBtn]} onPress={() => handleGenericAction(options[0])}><Text style={styles.actionButtonText}>A: {clean(options[0])}</Text></TouchableOpacity>
                        <TouchableOpacity style={[styles.actionButton, styles.optionBtn, styles.secondaryBtn]} onPress={() => handleGenericAction(options[1])}><Text style={styles.actionButtonText}>B: {clean(options[1])}</Text></TouchableOpacity>
                    </>
                ) : (
                    <TouchableOpacity style={[styles.actionButton, { backgroundColor: currentTile.color || '#334155' }]} onPress={() => handleGenericAction(currentTile.description || "Proceed")}>
                        <Text style={styles.actionButtonText}>{currentTile.price ? `PAY / COLLECT (₹${currentTile.price})` : "PROCEED"}</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    const renderKYC = () => (<View style={styles.miniGameContainer}><Text style={styles.gameTitle}>SELECT VALID GOVT ID</Text><View style={styles.kycRow}><TouchableOpacity style={styles.kycItem} onPress={() => updateStats(-200, 0, 0, 0, "Invalid. Fine ₹200.")}><MaterialCommunityIcons name="book" size={40} color="#94a3b8" /><Text style={styles.kycText}>Library</Text></TouchableOpacity><TouchableOpacity style={styles.kycItem} onPress={() => updateStats(0, 10, 0, 1, "Verified! XP +1")}><MaterialCommunityIcons name="card-account-details" size={40} color="#38bdf8" /><Text style={styles.kycText}>PAN / Aadhaar</Text></TouchableOpacity><TouchableOpacity style={styles.kycItem} onPress={() => updateStats(-100, 0, 0, 0, "Denied. Fine ₹100")}><MaterialCommunityIcons name="dumbbell" size={40} color="#94a3b8" /><Text style={styles.kycText}>Gym Card</Text></TouchableOpacity></View></View>);
    const renderQuiz = () => (<View style={styles.miniGameContainer}><Text style={styles.gameTitle}>QUIZ SAVER</Text><Text style={styles.questionText}>{currentTile.id === 5 ? "Regular maintenance of assets helps in?" : currentTile.id === 38 ? "Tax money is used for?" : "Fuel prices rise due to?"}</Text><TouchableOpacity style={styles.quizBtn} onPress={() => updateStats(-(currentTile.price ? currentTile.price / 2 : 100), 10, 0, 0, `Correct! Saved 50%.`)}><Text style={styles.btnText}>Correct Option</Text></TouchableOpacity><TouchableOpacity style={styles.quizBtn} onPress={() => updateStats(-(currentTile.price || 200), 0, 0, 0, `Wrong! Full Payment.`)}><Text style={styles.btnText}>Wrong Option</Text></TouchableOpacity></View>);
    const renderPhishing = () => (<View style={[styles.miniGameContainer, { backgroundColor: '#fff', borderColor: 'red', borderWidth: 2 }]}><Text style={[styles.gameTitle, { color: 'red', fontSize: 24 }]}>🎉 YOU WON! 🎉</Text><TouchableOpacity style={styles.phishBtn} onPress={() => updateStats(-1000, 0, 0, 0, "SCAMMED! Lost ₹1000.")}><Text style={styles.phishBtnText}>CLAIM PRIZE</Text></TouchableOpacity><TouchableOpacity style={styles.safeBtn} onPress={() => updateStats(0, 20, 0, 0, "Dodged! Know +20")}><Text style={styles.btnText}>DELETE MESSAGE</Text></TouchableOpacity></View>);
    const renderPlanSelect = () => (<View style={styles.miniGameContainer}><Text style={styles.gameTitle}>CHOOSE DATA PLAN</Text><View style={styles.kycRow}><TouchableOpacity style={[styles.kycItem, { backgroundColor: '#334155' }]} onPress={() => updateStats(-500, 0, 0, 0, "Exp! Lost ₹500.")}><Text style={styles.planTitle}>Gold</Text></TouchableOpacity><TouchableOpacity style={[styles.kycItem, { backgroundColor: '#0ea5e9', borderColor: '#fff' }]} onPress={() => updateStats(-150, 10, 0, 0, "Good! Paid ₹150.")}><Text style={styles.planTitle}>Smart</Text></TouchableOpacity><TouchableOpacity style={[styles.kycItem, { backgroundColor: '#334155' }]} onPress={() => updateStats(-300, 0, 0, 0, "Hidden fees! Paid ₹300.")}><Text style={styles.planTitle}>Cheap</Text></TouchableOpacity></View></View>);
    const renderTapper = () => (<View style={styles.miniGameContainer}><Text style={styles.gameTitle}>TAP FAST! ({tapCount}/10)</Text><TouchableOpacity style={styles.tapTarget} activeOpacity={0.5} onPress={() => { const newCount = tapCount + 1; setTapCount(newCount); if (newCount >= 10) updateStats(1500, 0, 0, 1, "Gig Complete! +₹1500."); }}><MaterialCommunityIcons name="gesture-tap" size={50} color="#fff" /></TouchableOpacity></View>);
    const renderVideo = () => (<View style={styles.miniGameContainer}><Text style={styles.gameTitle}>WATCHING...</Text><View style={styles.progressBar}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View><TouchableOpacity style={[styles.actionButton, { marginTop: 20 }]} onPress={() => { let curr = 0; const interval = setInterval(() => { curr += 10; setProgress(curr); if (curr >= 100) { clearInterval(interval); setTimeout(() => updateStats(0, 10, 20, 0, "Video Done!"), 500); } }, 100); }}><Text style={styles.actionButtonText}>PLAY</Text></TouchableOpacity></View>);
    const renderSlider = () => (<View style={styles.miniGameContainer}><Text style={styles.gameTitle}>CREDIT SCORE CHECK</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><MaterialCommunityIcons name="credit-card-check" size={50} color={activePlayer.stats.creditScore >= 650 ? "#4ade80" : "#ef4444"} /><Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold' }}>{activePlayer.stats.creditScore}</Text></View><TouchableOpacity style={[styles.actionButton, { marginTop: 20 }]} onPress={() => { if (activePlayer.stats.creditScore >= 650) updateStats(1000, 0, 20, 0, "Approved!"); else updateStats(0, 0, -10, 0, "Rejected."); }}><Text style={styles.actionButtonText}>CHECK</Text></TouchableOpacity></View>);
    const renderMarketRoll = () => (<View style={styles.miniGameContainer}><Text style={styles.gameTitle}>MARKET</Text><TouchableOpacity style={styles.diceContainer} onPress={() => { const r = Math.floor(Math.random() * 6) + 1; if (r % 2 === 0) updateStats(1000, 0, 0, 0, `UP! +1000`); else updateStats(-1000, 0, 0, 0, `CRASH! -1000`); }}><MaterialCommunityIcons name="dice-multiple" size={60} color="#facc15" /><Text style={styles.btnText}>ROLL</Text></TouchableOpacity></View>);

    const topRow = BOARD_DATA.slice(20, 31);
    const rightCol = BOARD_DATA.slice(31, 40);
    const bottomRow = [...BOARD_DATA.slice(0, 11)].reverse();
    const leftCol = [...BOARD_DATA.slice(11, 20)].reverse();
    const { left, top } = getPlayerCoordinates(activePlayer.pos); // Only useful for single view, need refactor for multi-token

    return (
        <View style={styles.outerContainer}>
            {/* HUD: Active Player Stats */}
            <View style={styles.hudContainer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={[styles.avatar, { backgroundColor: activePlayer.color }]}>
                        <Text style={styles.avatarText}>{activePlayer.id + 1}</Text>
                    </View>
                    <Text style={{ color: '#fff', fontWeight: 'bold' }}>{activePlayer.name}</Text>
                </View>
                <View style={styles.statItem}><MaterialCommunityIcons name="wallet" size={20} color="#4ade80" /><Text style={styles.statText}>₹{activePlayer.money}</Text></View>
                <View style={styles.statItem}><MaterialCommunityIcons name="brain" size={20} color="#60a5fa" /><Text style={styles.statText}>{activePlayer.stats.knowledge}</Text></View>
                <View style={styles.statItem}><MaterialCommunityIcons name="credit-card-check" size={20} color="#facc15" /><Text style={styles.statText}>{activePlayer.stats.creditScore}</Text></View>
            </View>

            {/* BOARD */}
            <View style={[styles.boardContainer, { width: BOARD_SIZE, height: BOARD_SIZE }]}>
                <View style={[styles.row, { height: TILE_SIZE }]}>{topRow.map(t => <Tile key={t.id} tile={t} width={TILE_SIZE} height={TILE_SIZE} />)}</View>
                <View style={[styles.middleSection, { height: TILE_SIZE * 9 }]}>
                    <View style={{ width: TILE_SIZE }}>{leftCol.map(t => <Tile key={t.id} tile={t} width={TILE_SIZE} height={TILE_SIZE} />)}</View>
                    <View style={styles.centerArea}>
                        <TouchableOpacity style={[styles.hubCircle, isRolling && styles.hubCircleActive, { borderColor: activePlayer.color }]} onPress={handleRollDice} activeOpacity={0.8}>
                            <Animated.View style={{ flexDirection: 'row', gap: 5, transform: [{ translateX: diceAnim }, { rotate: diceAnim.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) }] }}>
                                <MaterialCommunityIcons name={`dice-${dice[0]}` as any} size={40} color={isRolling ? "#94a3b8" : "#38bdf8"} />
                                <MaterialCommunityIcons name={`dice-${dice[1]}` as any} size={40} color={isRolling ? "#94a3b8" : "#38bdf8"} />
                            </Animated.View>
                            <Text style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', marginVertical: 5 }}>{dice[0] + dice[1]}</Text>
                            <Text style={styles.hubStatus}>{isRolling ? 'ROLLING...' : `${activePlayer.name.toUpperCase()} ROLL`}</Text>
                        </TouchableOpacity>
                    </View>
                    <View style={{ width: TILE_SIZE }}>{rightCol.map(t => <Tile key={t.id} tile={t} width={TILE_SIZE} height={TILE_SIZE} />)}</View>
                </View>
                <View style={[styles.row, { height: TILE_SIZE }]}>{bottomRow.map(t => <Tile key={t.id} tile={t} width={TILE_SIZE} height={TILE_SIZE} />)}</View>

                {/* RENDER ALL PLAYER TOKENS */}
                {players.map((p, idx) => {
                    const coords = getPlayerCoordinates(p.pos);
                    // Offset slightly so they don't overlap completely
                    const offset = idx * 4;
                    return (
                        <View
                            key={p.id}
                            style={[
                                styles.playerToken,
                                {
                                    width: TILE_SIZE / 1.5, height: TILE_SIZE / 1.5,
                                    backgroundColor: p.color,
                                    left: coords.left + (TILE_SIZE - TILE_SIZE / 1.5) / 2 + offset,
                                    top: coords.top + (TILE_SIZE - TILE_SIZE / 1.5) / 2 + offset
                                }
                            ]}
                        />
                    );
                })}
            </View>

            {/* MODAL */}
            <Modal animationType="fade" transparent={true} visible={showCard} onRequestClose={() => { }}>
                <View style={styles.modalOverlay}>
                    <Animated.View style={[styles.modalContent, {
                        borderColor: currentTile.color || '#38bdf8',
                        transform: [{ scale: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }]
                    }]}>
                        <View style={[styles.modalHeader, { backgroundColor: currentTile.color || '#0f172a' }]}>
                            <Text style={styles.modalTitle}>{currentTile.name}</Text>
                            <View style={styles.badge}><Text style={styles.badgeText}>{currentTile.type}</Text></View>
                        </View>
                        <ScrollView contentContainerStyle={styles.modalBody}>
                            {currentTile.lesson && <View style={styles.lessonBox}><MaterialCommunityIcons name="lightbulb-on" size={16} color="#f59e0b" /><Text style={styles.lessonText}>{currentTile.lesson}</Text></View>}
                            <Text style={styles.taskLabel}>{miniGameType === 'CHANCE' || miniGameType === 'COMMUNITY' ? "CARD DRAWN" : "MISSION"}</Text>
                            {(miniGameType === 'CHANCE' || miniGameType === 'COMMUNITY') ? (
                                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                                    <MaterialCommunityIcons name={miniGameType === 'CHANCE' ? "ticket-percent" : "treasure-chest"} size={50} color={miniGameType === 'CHANCE' ? "#fbbf24" : "#3b82f6"} />
                                </View>
                            ) : null}
                            <Text style={[styles.modalDescription, { fontSize: 13 }]}>{currentTile.description}</Text>

                            {(miniGameType === 'CHANCE' || miniGameType === 'COMMUNITY') && renderChanceCommunity()}
                            {miniGameType === 'UPI' && renderUPI()}
                            {miniGameType === 'KYC' && renderKYC()}
                            {miniGameType === 'QUIZ' && renderQuiz()}
                            {miniGameType === 'PHISHING' && renderPhishing()}
                            {miniGameType === 'PLAN_SELECT' && renderPlanSelect()}
                            {miniGameType === 'TAPPER' && renderTapper()}
                            {miniGameType === 'VIDEO' && renderVideo()}
                            {miniGameType === 'SLIDER' && renderSlider()}
                            {miniGameType === 'MARKET_ROLL' && renderMarketRoll()}
                            {miniGameType === 'PIN_ATM' && renderUPI()}
                            {miniGameType === 'DRAG_DROP' && renderKYC()}
                            {miniGameType === 'GENERIC' && renderGeneric()}

                        </ScrollView>
                    </Animated.View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    outerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#020617', padding: 10, paddingTop: 40 },
    hudContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 10, backgroundColor: '#1e293b', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
    statItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    statText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
    avatar: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 5 },
    avatarText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
    boardContainer: { backgroundColor: '#0f172a', borderRadius: 12, borderWidth: 2, borderColor: '#334155', overflow: 'hidden', position: 'relative' },
    row: { flexDirection: 'row' },
    middleSection: { flexDirection: 'row' },
    centerArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    hubCircle: { width: '65%', aspectRatio: 1, borderRadius: 1000, backgroundColor: '#1e293b', justifyContent: 'center', alignItems: 'center', borderWidth: 2, elevation: 5 },
    hubCircleActive: { transform: [{ scale: 0.98 }] },
    hubStatus: { color: '#64748b', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
    playerToken: { position: 'absolute', borderRadius: 50, borderWidth: 2, borderColor: '#fff', zIndex: 100, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.5 },
    modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.9)' },
    modalContent: { width: '90%', maxHeight: '75%', backgroundColor: '#1e293b', borderRadius: 12, borderWidth: 2, overflow: 'hidden' },
    modalHeader: { padding: 15, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#334155', flexDirection: 'row', gap: 10 },
    modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold', flex: 1 },
    badge: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
    badgeText: { color: '#94a3b8', fontSize: 10, fontWeight: '700' },
    modalBody: { padding: 20, alignItems: 'center' },
    lessonBox: { flexDirection: 'row', backgroundColor: 'rgba(245, 158, 11, 0.1)', padding: 10, borderRadius: 8, marginBottom: 20, gap: 10, alignItems: 'center' },
    lessonText: { color: '#fcd34d', fontSize: 12, fontStyle: 'italic', flex: 1 },
    taskLabel: { color: '#94a3b8', fontSize: 10, fontWeight: 'bold', letterSpacing: 2, marginBottom: 5 },
    modalDescription: { color: '#e2e8f0', fontSize: 14, textAlign: 'center', marginBottom: 20 },
    miniGameContainer: { width: '100%', alignItems: 'center', backgroundColor: '#0f172a', padding: 15, borderRadius: 8, gap: 10 },
    gameTitle: { color: '#38bdf8', fontWeight: 'bold', fontSize: 16, marginBottom: 10 },
    btnText: { color: '#fff', fontWeight: 'bold', textAlign: 'center' },
    questionText: { color: '#fff', fontSize: 16, textAlign: 'center', marginBottom: 15 },
    quizBtn: { width: '100%', backgroundColor: '#334155', padding: 15, borderRadius: 8, marginBottom: 8 },
    phishBtn: { backgroundColor: '#facc15', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center', marginBottom: 10 },
    phishBtnText: { color: '#000', fontWeight: 'bold', fontSize: 18 },
    safeBtn: { backgroundColor: '#22c55e', padding: 10, borderRadius: 8, width: '100%' },
    planTitle: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    planPrice: { color: '#94a3b8', fontSize: 14 },
    tapTarget: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#f43f5e', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#fff' },
    progressBar: { width: '100%', height: 10, backgroundColor: '#334155', borderRadius: 5, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: '#4ade80' },
    actionContainer: { width: '100%', gap: 10 },
    actionButton: { width: '100%', paddingVertical: 15, borderRadius: 8, alignItems: 'center', backgroundColor: '#3b82f6', paddingHorizontal: 10 },
    optionBtn: { marginBottom: 5 },
    secondaryBtn: { backgroundColor: '#475569' },
    actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 13, textAlign: 'center' },
    pinText: { color: '#fff', fontSize: 24, letterSpacing: 5 },
    keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
    key: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#334155', justifyContent: 'center', alignItems: 'center' },
    keyText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    kycRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
    kycItem: { alignItems: 'center', padding: 10, backgroundColor: '#1e293b', borderRadius: 8, width: '31%', borderWidth: 1, borderColor: '#334155' },
    kycText: { color: '#94a3b8', fontSize: 10, marginTop: 5, textAlign: 'center' },
    diceContainer: { flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', marginVertical: 10 },
});
