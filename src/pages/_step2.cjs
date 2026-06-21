const fs = require('fs')
const target = 'src/pages/OnlineMode.vue'
let c = fs.readFileSync(target, 'utf8')

// Replace matchMode with onlineMode everywhere in script
c = c.replace(/matchMode/g, 'onlineMode')

// Replace the online mode type
c = c.replace("const onlineMode = ref<'online' | 'local'>('online')", "const onlineMode = ref<'peer' | 'ai' | 'local'>('peer')")

// Replace roomId and add peer/joinRoomIdInput/opponentJoined/aiAthlete
c = c.replace("// \u5728\u7ebf\u623f\u95f4\u6a21\u62df\nconst roomId = ref('')\nconst isHost = ref(false)\nconst players = ref<Array<{ id: string; name: string; ready: boolean; isSelf: boolean }>>([])", "const peer = useOnlinePeer()\nconst joinRoomIdInput = ref('')\nconst isHost = ref(false)\nconst opponentJoined = ref(false)\nconst aiAthlete = ref<ATHLETE | null>(null)\nconst players = ref<Array<{ id: string; name: string; ready: boolean; isSelf: boolean }>>([])")

fs.writeFileSync(target, c, 'utf8')
console.log('step2 done')
