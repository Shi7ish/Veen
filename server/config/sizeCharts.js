// Size charts shown on the customization form. Values are in inches
// (chest = armpit to armpit, doubled; length = shoulder to hem).
// A product points to one of these through its `sizeChart` field.
const sizeCharts = {
    kids: [
        { size: '2 yrs', chest: 24, length: 15.5 },
        { size: '3 yrs', chest: 26, length: 17 },
        { size: '5 yrs', chest: 28, length: 18.5 },
        { size: '7 yrs', chest: 30, length: 20 },
        { size: '9 yrs', chest: 32, length: 21.5 },
        { size: '11 yrs', chest: 34, length: 23 },
        { size: '13 yrs', chest: 36, length: 24.5 }
    ],
    adult: [
        { size: 'XS', chest: 36, length: 25 },
        { size: 'S', chest: 38, length: 26 },
        { size: 'M', chest: 40, length: 27 },
        { size: 'L', chest: 42, length: 28 },
        { size: 'XL', chest: 44, length: 29 },
        { size: '2XL', chest: 46, length: 30 },
        { size: '3XL', chest: 48, length: 31 }
        // 4XL and 5XL are sold but the catalogue gives no measurements for them yet.
    ]
}

export default sizeCharts
