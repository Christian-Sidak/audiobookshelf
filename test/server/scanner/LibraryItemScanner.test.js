const { expect } = require('chai')
const sinon = require('sinon')

const Database = require('../../../server/Database')
const BookScanner = require('../../../server/scanner/BookScanner')
const PodcastScanner = require('../../../server/scanner/PodcastScanner')
const LibraryItemScanner = require('../../../server/scanner/LibraryItemScanner')
const { LogLevel } = require('../../../server/utils/constants')

describe('LibraryItemScanner', () => {
  let libraryScan
  let libraryItemData
  let librarySettings
  let findOneStub
  let libraryItemModelStub

  beforeEach(() => {
    libraryScan = {
      logs: [],
      authorsNumBooksChangedIds: new Set(),
      addLog(level, message) {
        this.logs.push({ level, message })
      }
    }

    libraryItemData = {
      libraryId: 'lib-1',
      path: '/audiobooks/Author/Book',
      relPath: 'Author/Book',
      ino: '12345',
      mediaType: 'book'
    }

    librarySettings = {}

    findOneStub = sinon.stub()
    libraryItemModelStub = sinon.stub(Database, 'libraryItemModel').get(() => ({
      findOne: findOneStub
    }))
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('scanNewLibraryItem', () => {
    it('should skip creation when an item with the same path already exists', async () => {
      const existingItem = { id: 'existing-id', relPath: 'Author/Book' }
      findOneStub.resolves(existingItem)
      const bookScannerStub = sinon.stub(BookScanner, 'scanNewBookLibraryItem')

      const result = await LibraryItemScanner.scanNewLibraryItem(libraryItemData, librarySettings, libraryScan)

      expect(result).to.be.null
      expect(bookScannerStub.called).to.be.false
      const debugLog = libraryScan.logs.find((l) => l.level === LogLevel.DEBUG && l.message.includes('already exists'))
      expect(debugLog).to.exist
    })

    it('should skip creation when an item with the same inode already exists', async () => {
      const existingByIno = { id: 'existing-ino-id', relPath: 'Author/Book' }
      findOneStub.onFirstCall().resolves(null) // path check: not found
      findOneStub.onSecondCall().resolves(existingByIno) // inode check: found
      const bookScannerStub = sinon.stub(BookScanner, 'scanNewBookLibraryItem')

      const result = await LibraryItemScanner.scanNewLibraryItem(libraryItemData, librarySettings, libraryScan)

      expect(result).to.be.null
      expect(bookScannerStub.called).to.be.false
      const debugLog = libraryScan.logs.find((l) => l.level === LogLevel.DEBUG && l.message.includes('inode'))
      expect(debugLog).to.exist
    })

    it('should create the item when no duplicate exists', async () => {
      const createdItem = { id: 'new-id', relPath: 'Author/Book' }
      findOneStub.resolves(null)
      sinon.stub(BookScanner, 'scanNewBookLibraryItem').resolves(createdItem)

      const result = await LibraryItemScanner.scanNewLibraryItem(libraryItemData, librarySettings, libraryScan)

      expect(result).to.equal(createdItem)
      const infoLog = libraryScan.logs.find((l) => l.level === LogLevel.INFO && l.message.includes('Created new library item'))
      expect(infoLog).to.exist
    })

    it('should skip the inode check when ino is falsy', async () => {
      libraryItemData.ino = null
      const createdItem = { id: 'new-id', relPath: 'Author/Book' }
      findOneStub.resolves(null)
      sinon.stub(BookScanner, 'scanNewBookLibraryItem').resolves(createdItem)

      await LibraryItemScanner.scanNewLibraryItem(libraryItemData, librarySettings, libraryScan)

      // Only called once (path check) because ino is null
      expect(findOneStub.callCount).to.equal(1)
    })

    it('should delegate to PodcastScanner for podcast media type', async () => {
      libraryItemData.mediaType = 'podcast'
      const createdItem = { id: 'pod-id', relPath: 'Author/Book' }
      findOneStub.resolves(null)
      const podcastScannerStub = sinon.stub(PodcastScanner, 'scanNewPodcastLibraryItem').resolves(createdItem)
      const bookScannerStub = sinon.stub(BookScanner, 'scanNewBookLibraryItem')

      const result = await LibraryItemScanner.scanNewLibraryItem(libraryItemData, librarySettings, libraryScan)

      expect(result).to.equal(createdItem)
      expect(podcastScannerStub.calledOnce).to.be.true
      expect(bookScannerStub.called).to.be.false
    })
  })
})
