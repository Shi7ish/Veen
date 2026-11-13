// Set products (parent + child, family of four): who is in the set and which
// sizes each person can pick. A set product points here through its `setType`
// (who is in it) and `garment` (tee or hoodie) fields.
export const SET_TYPES = {
    'parent-child': {
        members: [
            { role: 'adult', label: 'Parent' },
            { role: 'kid', label: 'Child' }
        ]
    },
    'family-four': {
        members: [
            { role: 'adult', label: 'Adult 1' },
            { role: 'adult', label: 'Adult 2' },
            { role: 'kid', label: 'Kid 1' },
            { role: 'kid', label: 'Kid 2' }
        ]
    }
}

const KID_SIZES = ['2 yrs', '3 yrs', '5 yrs', '7 yrs', '9 yrs', '11 yrs', '13 yrs']

export const SET_SIZES = {
    tee: { adult: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'], kid: KID_SIZES },
    hoodie: { adult: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'], kid: KID_SIZES }
}
