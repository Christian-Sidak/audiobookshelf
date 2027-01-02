const { expect } = require('chai')

const PlaybackSessionManager = require('../../../server/managers/PlaybackSessionManager')

describe('PlaybackSessionManager', () => {
  let manager

  beforeEach(() => {
    manager = new PlaybackSessionManager()
  })

  afterEach(() => {
    manager.sessions = []
  })

  describe('clearLibraryIdForSessions', () => {
    it('nulls libraryId for all open sessions that belong to the given library', () => {
      manager.sessions = [
        { id: 's1', libraryId: 'lib-a', displayTitle: 'Book A' },
        { id: 's2', libraryId: 'lib-b', displayTitle: 'Book B' },
        { id: 's3', libraryId: 'lib-a', displayTitle: 'Book C' }
      ]

      manager.clearLibraryIdForSessions('lib-a')

      expect(manager.sessions[0].libraryId).to.be.null
      expect(manager.sessions[1].libraryId).to.equal('lib-b')
      expect(manager.sessions[2].libraryId).to.be.null
    })

    it('leaves sessions with a different libraryId unchanged', () => {
      manager.sessions = [{ id: 's1', libraryId: 'lib-b', displayTitle: 'Book B' }]

      manager.clearLibraryIdForSessions('lib-a')

      expect(manager.sessions[0].libraryId).to.equal('lib-b')
    })

    it('does nothing when there are no open sessions', () => {
      manager.sessions = []
      expect(() => manager.clearLibraryIdForSessions('lib-a')).to.not.throw()
    })

    it('does nothing when no sessions match the given libraryId', () => {
      manager.sessions = [{ id: 's1', libraryId: 'lib-b', displayTitle: 'Book B' }]

      manager.clearLibraryIdForSessions('lib-x')

      expect(manager.sessions[0].libraryId).to.equal('lib-b')
    })
  })
})
