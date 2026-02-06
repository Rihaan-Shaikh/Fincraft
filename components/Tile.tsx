import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Tile as TileType } from '../game/types';

interface TileProps {
    tile: TileType;
    width: number;
    height: number;
}

export function Tile({ tile, width, height }: TileProps) {
    const isCorner = tile.type === 'CORNER';
    const isSpecial = tile.type === 'CHANCE' || tile.type === 'COMMUNITY' || tile.type === 'TAX';

    // Dynamic border color based on tile type
    const borderColor = tile.color || (isCorner ? '#fff' : isSpecial ? '#aaa' : '#555');
    const bgColor = isCorner ? '#1e293b' : '#0f172a'; // Dark slate vs Darker slate

    return (
        <View style={[
            styles.cardContainer,
            {
                width: width - 2, // Add gap
                height: height - 2, // Add gap
                backgroundColor: bgColor,
                borderColor: borderColor,
            }
        ]}>
            <View style={[styles.glowStrip, { backgroundColor: borderColor, opacity: 0.8 }]} />

            <View style={styles.content}>
                <Text
                    style={[styles.name, { fontSize: width * 0.14 }]}
                    numberOfLines={3}
                >
                    {tile.name}
                </Text>

                {tile.price ? (
                    <Text style={[styles.price, { fontSize: width * 0.12 }]}>
                        ₹{tile.price}
                    </Text>
                ) : (
                    <Text style={[styles.typeText, { fontSize: width * 0.1 }]}>
                        {tile.type}
                    </Text>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    cardContainer: {
        margin: 1,
        borderRadius: 6,
        borderWidth: 1,
        overflow: 'hidden',
        justifyContent: 'flex-start',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.5,
        shadowRadius: 1,
        elevation: 2,
    },
    glowStrip: {
        width: '100%',
        height: 4,
        marginBottom: 2,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 2,
        width: '100%',
    },
    name: {
        textAlign: 'center',
        fontWeight: '700',
        color: '#e2e8f0', // Light text
        marginBottom: 2,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    price: {
        textAlign: 'center',
        color: '#94a3b8', // Muted text
        fontWeight: '600',
    },
    typeText: {
        textAlign: 'center',
        color: '#64748b',
        fontSize: 8,
    }
});
