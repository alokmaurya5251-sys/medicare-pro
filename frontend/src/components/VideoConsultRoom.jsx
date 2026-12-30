import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Languages,
  Captions,
  X,
  User as UserIcon,
  Radio,
} from 'lucide-react';
import toast from 'react-hot-toast';
import RealtimeInterpreter from './RealtimeInterpreter';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const VideoConsultRoom = ({ isOpen, onClose, appointment, currentUser }) => {
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [showInterpreter, setShowInterpreter] = useState(true);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [liveCaption, setLiveCaption] = useState(null);
  const [callStatus, setCallStatus] = useState('Initializing camera & mic...');
  const [remoteConnected, setRemoteConnected] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const pcRef = useRef(null);
  const socketRef = useRef(null);
  const captionTimerRef = useRef(null);

  const handleNewTranslatedMessage = (msg) => {
    setLiveCaption({
      speaker: msg.senderName || (msg.senderRole === 'doctor' ? 'Doctor' : 'Patient'),
      translated: msg.displayText || msg.translatedText || msg.originalText,
      original: msg.originalText,
      isMine: msg.isMine,
    });
    if (captionTimerRef.current) clearTimeout(captionTimerRef.current);
    captionTimerRef.current = setTimeout(() => {
      setLiveCaption(null);
    }, 10000);
  };

  useEffect(() => {
    if (!isOpen || !appointment?._id) return;

    let isMounted = true;
    setRemoteConnected(false);
    setCallStatus('Connecting media & consultation room...');

    const createPeerConnection = (socket) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      pc.ontrack = (event) => {
        if (remoteVideoRef.current && event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0];
          setRemoteConnected(true);
          setCallStatus('Connected');
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc-ice-candidate', {
            appointmentId: appointment._id,
            candidate: event.candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
          setRemoteConnected(false);
          setCallStatus('Peer disconnected — waiting for reconnect...');
        }
      };

      pcRef.current = pc;
      return pc;
    };

    const initRoom = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch {
        toast.error('Camera/mic access unavailable. You can still use the Live Interpreter.');
        setCallStatus('Media unavailable — Interpreter active');
      }

      const socket = io({
        path: '/socket.io',
        transports: ['polling', 'websocket'],
      });
      socketRef.current = socket;

      socket.on('connect', () => {
        setCallStatus('Waiting for participant to join...');
        socket.emit('webrtc-join', {
          appointmentId: appointment._id,
          role: currentUser?.role,
          name: currentUser?.name,
        });
      });

      socket.on('webrtc-peer-joined', async ({ name }) => {
        setCallStatus(`Connecting to ${name || 'participant'}...`);
        const pc = pcRef.current || createPeerConnection(socket);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('webrtc-offer', { appointmentId: appointment._id, offer });
        } catch (err) {
          console.error('WebRTC offer error:', err);
        }
      });

      socket.on('webrtc-offer', async ({ offer }) => {
        const pc = pcRef.current || createPeerConnection(socket);
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('webrtc-answer', { appointmentId: appointment._id, answer });
        } catch (err) {
          console.error('WebRTC answer error:', err);
        }
      });

      socket.on('webrtc-answer', async ({ answer }) => {
        if (!pcRef.current) return;
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          setCallStatus('Connected');
        } catch (err) {
          console.error('WebRTC remote answer error:', err);
        }
      });

      socket.on('webrtc-ice-candidate', async ({ candidate }) => {
        if (!pcRef.current || !candidate) return;
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore late ICE candidates
        }
      });

      socket.on('webrtc-peer-left', () => {
        setRemoteConnected(false);
        setCallStatus('Participant left the video call');
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = null;
        }
      });
    };

    initRoom();

    return () => {
      isMounted = false;
      socketRef.current?.emit('webrtc-leave', { appointmentId: appointment._id });
      socketRef.current?.disconnect();
      socketRef.current = null;
      pcRef.current?.close();
      pcRef.current = null;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    };
  }, [isOpen, appointment?._id, currentUser?.name, currentUser?.role]);

  const toggleMic = () => {
    const audioTrack = localStreamRef.current?.getAudioTracks()?.[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setMicEnabled(audioTrack.enabled);
    }
  };

  const toggleCam = () => {
    const videoTrack = localStreamRef.current?.getVideoTracks()?.[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setCamEnabled(videoTrack.enabled);
    }
  };

  if (!isOpen || !appointment) return null;

  const peerName =
    currentUser?.role === 'doctor'
      ? appointment.patient?.name || 'Patient'
      : `Dr. ${appointment.doctor?.name || 'Doctor'}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 rounded-2xl w-full max-w-6xl h-[90vh] border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-600/20 text-teal-400 flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold">Video Consultation Room</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <Radio className="w-2.5 h-2.5" />
                  {callStatus}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                With {peerName} • {appointment.appointmentDate} ({appointment.timeSlot})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCaptionsEnabled((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border ${
                captionsEnabled
                  ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
              title="Toggle live translated subtitles on video"
            >
              <Captions className="w-3.5 h-3.5" />
              {captionsEnabled ? 'Captions On' : 'Captions Off'}
            </button>
            <button
              type="button"
              onClick={() => setShowInterpreter((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
                showInterpreter
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              {showInterpreter ? 'Hide Interpreter' : 'Show Interpreter'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Video + Docked Interpreter Area */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-4 gap-4">
          {/* Video Stage */}
          <div className="flex-1 flex flex-col gap-3 min-h-[260px]">
            <div className="relative flex-1 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className={`w-full h-full object-cover ${remoteConnected ? 'block' : 'hidden'}`}
              />
              {!remoteConnected && (
                <div className="text-center text-slate-400 p-6">
                  <div className="w-16 h-16 rounded-full bg-slate-800 mx-auto mb-3 flex items-center justify-center">
                    <UserIcon className="w-8 h-8 text-slate-500" />
                  </div>
                  <p className="text-sm font-semibold text-slate-200">{peerName}</p>
                  <p className="text-xs text-slate-400 mt-1">{callStatus}</p>
                </div>
              )}

              {/* Live Translated Captions Overlay */}
              {captionsEnabled && liveCaption && (
                <div className="absolute bottom-4 left-4 right-44 sm:right-52 pointer-events-none flex justify-start">
                  <div className="bg-slate-950/85 backdrop-blur-md border border-slate-700/80 rounded-xl px-4 py-2.5 shadow-xl max-w-xl">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400">
                        {liveCaption.isMine ? 'You' : liveCaption.speaker}
                      </span>
                      <span className="text-[10px] text-slate-400">Live Translation</span>
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-white leading-snug">
                      {liveCaption.translated}
                    </p>
                    {liveCaption.original && liveCaption.original !== liveCaption.translated && (
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {liveCaption.original}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Local Picture-in-Picture */}
              <div className="absolute bottom-4 right-4 w-36 sm:w-44 aspect-video bg-slate-900 rounded-xl border border-slate-700 overflow-hidden shadow-lg">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold bg-black/60 text-white px-1.5 py-0.5 rounded">
                  You
                </span>
              </div>
            </div>

            {/* Call Controls */}
            <div className="flex items-center justify-center gap-3 py-1">
              <button
                type="button"
                onClick={toggleMic}
                className={`w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition ${
                  micEnabled
                    ? 'bg-slate-800 hover:bg-slate-700 text-white'
                    : 'bg-rose-600 text-white'
                }`}
                title={micEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
              >
                {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={toggleCam}
                className={`w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition ${
                  camEnabled
                    ? 'bg-slate-800 hover:bg-slate-700 text-white'
                    : 'bg-rose-600 text-white'
                }`}
                title={camEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
              >
                {camEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                Leave Call
              </button>
            </div>
          </div>

          {/* Docked Realtime Interpreter (kept mounted so live captions work even when panel is hidden) */}
          <div
            className={
              showInterpreter
                ? 'w-full lg:w-[420px] h-[360px] lg:h-full shrink-0'
                : 'hidden'
            }
          >
            <RealtimeInterpreter
              isOpen={isOpen}
              onClose={() => setShowInterpreter(false)}
              appointment={appointment}
              currentUser={currentUser}
              onNewMessage={handleNewTranslatedMessage}
              embedded
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoConsultRoom;
