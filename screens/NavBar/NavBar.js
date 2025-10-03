import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';

import Home from './../Home/Home';
import Reels from './../Reels/Reels';
import MyCompetitions from '../MyCompetitions/MyCompetitions';
import MyVideos from '../MyVideos/MyVideos';
import Search from '../Search/Search';
import HomeIcon from './../../assets/images/home-icon.svg';
import ReelsIcon from './../../assets/images/video.svg';
import NyCompIcon from './../../assets/images/person.svg';
import SearchIcon from './../../assets/images/search.svg';

const Tab = createBottomTabNavigator();

// Enhanced Custom Tab Bar Background
const TabBarBackground = () => {
    return (
        <LinearGradient
            colors={['#ffffff', '#f8f9fa']}
            style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
            }}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
        />
    );
};

// Enhanced Icon Container
const EnhancedIcon = ({ route, focused, children }) => {
    if (focused) {
        return (
            <View style={{
                backgroundColor: '#B94EA0',
                borderRadius: 25,
                width: 50,
                height: 50,
                justifyContent: 'center',
                alignItems: 'center',
                elevation: 8,
                shadowColor: '#B94EA0',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.4,
                shadowRadius: 8,
            }}>
                <LinearGradient
                    colors={['#B94EA0', '#764ba2']}
                    style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    {children}
                </LinearGradient>
            </View>
        );
    }
    
    return (
        <View style={{
            width: 50,
            height: 50,
            justifyContent: 'center',
            alignItems: 'center',
        }}>
            {children}
        </View>
    );
};

export default NavBar = () => {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                tabBarIcon: ({ focused, color, size }) => {
                    let iconElement;
                    
                    if (route.name === 'Home') {
                        iconElement = <HomeIcon width={focused ? 25 : 28} height={focused ? 25 : 28} fill={focused ? '#fff' : '#666'} />;
                    }
                    else if (route.name === 'Search') {
                        iconElement = <SearchIcon width={focused ? 25 : 28} height={focused ? 25 : 28} fill={focused ? '#fff' : '#666'} />;
                    }
                    else if (route.name === 'Reels') {
                        iconElement = <ReelsIcon width={focused ? 25 : 28} height={focused ? 25 : 28} fill={focused ? '#fff' : '#666'} />;
                    }
                    else if (route.name === 'MyVideos') {
                        iconElement = <Icon name={focused ? 'videocam' : 'videocam-outline'} size={focused ? 25 : 28} color={focused ? '#fff' : '#666'} />;
                    }
                    else if (route.name === 'MyComps') {
                        iconElement = <NyCompIcon width={focused ? 28 : 32} height={focused ? 28 : 32} fill={focused ? '#fff' : '#666'} />;
                    }

                    return (
                        <EnhancedIcon route={route} focused={focused}>
                            {iconElement}
                        </EnhancedIcon>
                    );
                },
                tabBarActiveTintColor: '#B94EA0',
                tabBarInactiveTintColor: '#666',
                tabBarBackground: () => <TabBarBackground />,
                tabBarStyle: {
                    position: 'absolute',
                    backgroundColor: 'transparent',
                    borderTopWidth: 0,
                    elevation: 20,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -4 },
                    shadowOpacity: 0.15,
                    shadowRadius: 12,
                    height: Platform.OS === 'ios' ? 85 : 70,
                    paddingBottom: Platform.OS === 'ios' ? 25 : 15,
                    paddingTop: 10,
                    borderTopLeftRadius: 20,
                    borderTopRightRadius: 20,
                },
                tabBarShowLabel: false,
                tabBarItemStyle: {
                    paddingVertical: 5,
                },
            })}
        >
            <Tab.Screen name="Home" component={Home} options={{ headerShown: false }} />
            <Tab.Screen name="Search" component={Search} options={{ headerShown: false }} />
            <Tab.Screen name="Reels" component={Reels} options={{ headerShown: false }} initialParams={{value: 'ALL', vId: null}} />
            {/* <Tab.Screen name="MyVideos" component={MyVideos} options={{ headerShown: false }} initialParams={{vId: null}} /> */}
            <Tab.Screen name="MyComps" component={MyCompetitions} options={{ headerShown: false }} />
        </Tab.Navigator>
    );
};
