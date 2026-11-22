import {
  MAX_PROFILE_PHOTO_BYTES,
  readFileAsDataUrl,
  validateProfilePhoto,
} from './profile-photo.util';

describe('validateProfilePhoto', () => {
  it('accepts images up to the maximum size', () => {
    expect(validateProfilePhoto({ type: 'image/png', size: MAX_PROFILE_PHOTO_BYTES })).toBeNull();
  });

  it('rejects files that are not images', () => {
    expect(validateProfilePhoto({ type: 'application/pdf', size: 100 })).toBe('not-an-image');
  });

  it('rejects images over the maximum size', () => {
    expect(validateProfilePhoto({ type: 'image/jpeg', size: MAX_PROFILE_PHOTO_BYTES + 1 })).toBe(
      'too-large',
    );
  });
});

describe('readFileAsDataUrl', () => {
  it('reads the file as a data URL', async () => {
    const file = new Blob(['hi'], { type: 'image/png' });
    await expect(readFileAsDataUrl(file)).resolves.toBe('data:image/png;base64,aGk=');
  });
});
