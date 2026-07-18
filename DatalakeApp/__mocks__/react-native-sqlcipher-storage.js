/**
 * Jest mock for react-native-sqlcipher-storage.
 * Provides an in-memory stub so DatabaseHelper can be tested without a device.
 */
const SQLite = {
  DEBUG: jest.fn(),
  enablePromise: jest.fn(),
  openDatabase: jest.fn(() =>
    Promise.resolve({
      executeSql: jest.fn(() => Promise.resolve([{ rows: { length: 0, item: jest.fn() } }])),
      close: jest.fn(),
    })
  ),
};

module.exports = SQLite;
