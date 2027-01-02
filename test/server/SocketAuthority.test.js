const http = require('http')
const { expect } = require('chai')

const SocketAuthority = require('../../server/SocketAuthority')
const { makeUser, connectUsers } = require('./socketTestUtils')

describe('SocketAuthority', () => {
  let sockets

  afterEach(() => {
    sockets?.restore()
    sockets = null
  })

  describe('libraryEmitter', () => {
    it('sends only to users who can access the library', () => {
      const admin = makeUser('admin', 'admin')
      const allLibraries = makeUser('all', 'user')
      const libraryA = makeUser('a', 'user', { accessAllLibraries: false, librariesAccessible: ['lib-a'] })
      const libraryB = makeUser('b', 'user', { accessAllLibraries: false, librariesAccessible: ['lib-b'] })
      sockets = connectUsers([admin, allLibraries, libraryA, libraryB])

      SocketAuthority.libraryEmitter('author_updated', { id: 'author-1', libraryId: 'lib-b' }, 'lib-b')

      expect(sockets.received('admin', 'author_updated')).to.have.length(1)
      expect(sockets.received('all', 'author_updated')).to.have.length(1)
      expect(sockets.received('b', 'author_updated')).to.deep.equal([{ id: 'author-1', libraryId: 'lib-b' }])
      expect(sockets.received('a', 'author_updated')).to.have.length(0)
    })
  })

  describe('initialize', () => {
    let httpServer
    let savedRouterBasePath

    beforeEach(() => {
      httpServer = http.createServer()
      savedRouterBasePath = global.RouterBasePath
      SocketAuthority.socketIoServers = []
      SocketAuthority.clients = {}
    })

    afterEach(async () => {
      global.RouterBasePath = savedRouterBasePath
      await SocketAuthority.close()
    })

    it('creates one server without destroyUpgrade restriction when RouterBasePath is not set', () => {
      global.RouterBasePath = ''
      SocketAuthority.initialize({ server: httpServer })

      expect(SocketAuthority.socketIoServers).to.have.length(1)
      expect(SocketAuthority.socketIoServers[0].engine.opts.destroyUpgrade).to.not.equal(false)
    })

    it('creates a legacy server with destroyUpgrade disabled when RouterBasePath is set', () => {
      global.RouterBasePath = '/audiobookshelf'
      SocketAuthority.initialize({ server: httpServer })

      expect(SocketAuthority.socketIoServers).to.have.length(2)
      const legacyServer = SocketAuthority.socketIoServers.find((s) => s.path === '/socket.io')
      expect(legacyServer, 'legacy server at /socket.io').to.exist
      expect(legacyServer.engine.opts.destroyUpgrade).to.equal(false)
    })

    it('creates a base-path server with default destroyUpgrade when RouterBasePath is set', () => {
      global.RouterBasePath = '/audiobookshelf'
      SocketAuthority.initialize({ server: httpServer })

      const basePathServer = SocketAuthority.socketIoServers.find((s) => s.path === '/audiobookshelf/socket.io')
      expect(basePathServer, 'base-path server at /audiobookshelf/socket.io').to.exist
      expect(basePathServer.engine.opts.destroyUpgrade).to.not.equal(false)
    })
  })
})
