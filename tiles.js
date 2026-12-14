// Indicator property, display name, fallback icon, settings panel
export const tiles = {
    wired: ['_wiredToggle', '有线', 'network-wired-disconnected-symbolic', 'network'],
    wifi: ['_wirelessToggle', 'Wi-Fi', 'network-wireless-offline-symbolic', 'wifi'],
    modem: ['_modemToggle', '移动网络', 'network-cellular-offline-symbolic', 'wwan'],
    tether: ['_btToggle', '蓝牙网络', 'bluetooth-symbolic', 'network'],
    vpn: ['_vpnToggle', 'VPN', 'network-vpn-symbolic', 'network'],
    bluetooth: ['_bluetooth', '蓝牙', 'bluetooth-symbolic', 'bluetooth'],
    power: ['_powerProfiles', '电源模式', 'power-profile-balanced-symbolic', 'power'],
    night: ['_nightLight', '夜灯', 'night-light-symbolic', 'display'],
    dark: ['_darkMode', '暗色样式', 'weather-clear-night-symbolic', 'appearance'],
    dnd: ['_doNotDisturb', '请勿打扰', 'notifications-disabled-symbolic', 'notifications'],
    keyboard: ['_backlight', '键盘背光', 'display-brightness-symbolic', 'power'],
    airplane: ['_rfkill', '飞行模式', 'airplane-mode-symbolic', 'wifi'],
    rotate: ['_autoRotate', '自动旋转', 'object-rotate-right-symbolic', 'display'],
};
