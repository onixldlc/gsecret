/**
 * Decoder for Google Authenticator's `otpauth-migration://` export format.
 *
 * Format reference (reverse-engineered protobuf schema):
 *   message MigrationPayload {
 *     repeated OtpParameters otp_parameters = 1;
 *     // ...other fields ignored
 *   }
 *   message OtpParameters {
 *     bytes  secret    = 1;
 *     string name      = 2;
 *     string issuer    = 3;
 *     // algorithm, digits, type, counter ignored — TOTP-SHA1-6 covers the vast majority
 *   }
 */

const TEXT_DECODER = new TextDecoder();

function parseOtpParams(buf) {
  let secret = null, name = null, issuer = null;

  Protobuf.iterateFields(buf, (field, value, wire) => {
    if (wire !== 2) return;
    if (field === 1) secret = value;
    else if (field === 2) name = TEXT_DECODER.decode(value);
    else if (field === 3) issuer = TEXT_DECODER.decode(value);
  });

  return { secret, name, issuer };
}

function parseMigrationPayload(buf) {
  const accounts = [];
  Protobuf.iterateFields(buf, (field, value, wire) => {
    if (wire === 2 && field === 1) accounts.push(parseOtpParams(value));
  });
  return accounts;
}

function base32encode(bytes) {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0, val = 0, out = '';
  for (const b of bytes) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += alpha[(val >> bits) & 31];
    }
  }
  if (bits > 0) out += alpha[(val << (5 - bits)) & 31];
  while (out.length % 8) out += '=';
  return out;
}

/**
 * Decode a full `otpauth-migration://offline?data=...` URL.
 * Returns an array of { name, issuer, secret } where `secret` is a Base32 string.
 */
function decodeMigrationUrl(url) {
  url = url.trim();
  if (!url.startsWith('otpauth-migration://')) {
    throw new Error('Not a valid otpauth-migration:// URL');
  }
  const data = new URL(url).searchParams.get('data');
  if (!data) throw new Error('No data parameter in URL');

  const bin = atob(data);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);

  return parseMigrationPayload(buf).map(acc => ({
    name: acc.name,
    issuer: acc.issuer,
    secret: acc.secret ? base32encode(acc.secret) : null,
  }));
}

window.MigrationDecoder = { decodeMigrationUrl };