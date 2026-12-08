/** Test data for the delivery location story (AMZ-9). */
export const LOCATION_DATA = {
  validPincode: '400001',
  validLocation: 'Mumbai 400001',
  invalidPincode: '000000',
  dialog: {
    title: 'Choose your location',
    text: 'Select a delivery location to see product availability and delivery options',
    signIn: 'Sign in to see your addresses',
    placeholder: 'or enter an Indian pincode',
  },
  messages: {
    invalidPincode: 'Please enter a valid pincode',
  },
};
