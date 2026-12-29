"""Verify the reviewed archive and exercise isolated packaging faults."""
from io import BytesIO
import unittest
from zipfile import ZipFile, BadZipFile
from candidate import archive, checksums, payload, pinned, verify


class CandidateTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = payload()
        cls.raw = pinned()

    def test_rebuild(self):
        self.assertEqual(len(self.files), 52)
        verify(self.raw, self.files)

    def test_member_corruption(self):
        start = self.raw.index(self.files['index.html'])
        damaged = bytearray(self.raw)
        damaged[start+1] ^= 1
        self.assertRaises(BadZipFile, verify, damaged, self.files)

    def test_edited_payload(self):
        for name, change in [('LICENSE', None), ('../extra', b'more'), ('index.html', b'replaced')]:
            with self.subTest(name=name):
                edited = self.files.copy()
                del edited['SHA256SUMS']
                if change is None:
                    del edited[name]
                else:
                    edited[name] = change
                edited['SHA256SUMS'] = checksums(edited)
                self.assertRaises(ValueError, verify, archive(edited), self.files)

    def test_envelope(self):
        stream = BytesIO(self.raw)
        with ZipFile(stream, 'a') as z:
            z.comment = b'different envelope'
        self.assertRaisesRegex(ValueError, 'envelope', verify, stream.getvalue(), self.files)


if __name__ == '__main__':
    unittest.main()
