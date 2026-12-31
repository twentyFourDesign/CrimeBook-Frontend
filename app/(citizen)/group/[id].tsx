import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
  Modal,
  Alert,
  Image,
  ScrollView,
} from "react-native";
import { Text, TextInput } from "../../../src/components/common/Text";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { LoadingState } from "../../../src/components/common/LoadingState";
import { Icon } from "../../../src/components/common/Icon";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { Audio, ResizeMode, Video } from "expo-av";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../../src/components/citizen/CitizenShell";
import { Skeleton } from "../../../src/components/common/Skeleton";
import {
  createGroupPost,
  fetchGroupDetail,
  fetchGroupPosts,
  joinCommunityGroup,
  leaveCommunityGroup,
  inviteToGroup,
  uploadCrimeMediaFile,
  fetchGroupMessages,
  sendGroupMessage } from "../../../src/auth/api";
import type { CommunityGroup, GroupPost, GroupMessage } from "../../../src/auth/types";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";
import { Fact } from "../../../src/components/common/ProfileParts";
import { ScreenTitle } from "../../../src/components/common/ScreenTitle";
import { dateTime, shortDate } from "../../../src/constants/labels";
import { HEADING_FONT } from "../../../src/theme/fonts";

function PostMediaGallery({
  media,
  activeMediaId,
  onPlayAudio
}: {
  media: any[],
  activeMediaId: string | null,
  onPlayAudio: (id: string, uri: string) => void
}) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const photos = media.filter(m => m.mediaType === "PHOTO");
  const videos = media.filter(m => m.mediaType === "VIDEO");
  const audios = media.filter(m => m.mediaType === "AUDIO");
  const docs = media.filter(m => m.mediaType === "DOCUMENT" || (!photos.includes(m) && !videos.includes(m) && !audios.includes(m)));

  return (
    <View style={styles.postMediaGallery}>
      {photos.length > 0 && <PostImageGrid images={photos} />}

      {videos.map(v => (
        <PostVideoPlayer key={v.id} video={v} />
      ))}

      {audios.map(a => (
        <PostAudioCard
          key={a.id}
          audio={a}
          isPlaying={activeMediaId === a.id}
          onToggle={() => onPlayAudio(a.id, a.fileUrl)}
        />
      ))}

      {docs.map(d => (
        <TouchableOpacity key={d.id} style={styles.mediaAttachmentItem} onPress={() => Alert.alert("Download", `Opening ${d.fileName}...`)}>
          <Icon name="document-text" size={20} color={ui.accent} />
          <Text style={styles.mediaAttachmentName} numberOfLines={1}>{d.fileName}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function PostImageGrid({ images }: { images: any[] }) {
  const styles = useStyles();
  const count = images.length;
  if (count === 1) {
    return (
      <View style={styles.imageGrid1}>
        <Image source={{ uri: images[0].fileUrl }} style={styles.gridImageFull} resizeMode="cover" />
      </View>
    );
  }
  if (count === 2) {
    return (
      <View style={styles.imageGrid2}>
        <Image source={{ uri: images[0].fileUrl }} style={styles.gridImageHalf} />
        <Image source={{ uri: images[1].fileUrl }} style={styles.gridImageHalf} />
      </View>
    );
  }
  return (
    <View style={styles.imageGrid3}>
      <Image source={{ uri: images[0].fileUrl }} style={styles.gridImageMain} />
      <View style={styles.gridImageSideCol}>
        <Image source={{ uri: images[1].fileUrl }} style={styles.gridImageSide} />
        <View style={styles.gridImageMoreContainer}>
          <Image source={{ uri: images[2].fileUrl }} style={styles.gridImageSide} />
          {count > 3 && (
            <View style={styles.gridMoreOverlay}>
              <Text style={styles.gridMoreText}>+{count - 3}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function PostVideoPlayer({ video }: { video: any }) {
  const styles = useStyles();
  return (
    <View style={styles.videoPlayerContainer}>
      <Video
        source={{ uri: video.fileUrl }}
        style={styles.videoPlayer}
        useNativeControls
        resizeMode={ResizeMode.CONTAIN}
        isLooping={false}
      />
    </View>
  );
}

function PostAudioCard({ audio, isPlaying, onToggle }: { audio: any, isPlaying: boolean, onToggle: () => void }) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  return (
    <TouchableOpacity style={styles.audioCard} onPress={onToggle} activeOpacity={0.8}>
      <View style={styles.audioIconContainer}>
        <Icon name={isPlaying ? "pause" : "play"} size={22} color={ui.onFill} />
      </View>
      <View style={styles.audioInfo}>
        <Text style={styles.audioName} numberOfLines={1}>{audio.fileName}</Text>
        <Text style={styles.audioSubtext}>{isPlaying ? "Playing..." : "Tap to listen"}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function GroupDetail() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [group, setGroup] = useState<CommunityGroup | null>(null);
  const [posts, setPosts] = useState<GroupPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newPostContent, setNewPostContent] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [joinLoading, setJoinLoading] = useState(false);
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<{
    uri: string;
    name: string;
    mimeType: string;
    type: "PHOTO" | "VIDEO" | "AUDIO" | "DOCUMENT";
  }[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [mediaMenuVisible, setMediaMenuVisible] = useState(false);

  // UX Overhaul State
  const [activeTab, setActiveTab] = useState<"feed" | "chat" | "info">("feed");
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  // Media Playback
  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);
  const audioSound = useRef<Audio.Sound | null>(null);

  // Audio Cleanup
  useEffect(() => {
    return () => {
      const sound = audioSound.current;
      if (sound) {
        sound.unloadAsync().catch(() => null);
      }
    };
  }, []);

  const handlePlayAudio = async (id: string, uri: string) => {
    try {
      if (activeMediaId === id) {
        await audioSound.current?.pauseAsync();
        setActiveMediaId(null);
        return;
      }

      const snd = audioSound.current;
      if (snd) {
        await snd.unloadAsync();
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true }
      );
      audioSound.current = sound;
      setActiveMediaId(id);

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setActiveMediaId(null);
        }
      });
    } catch (err) {
      console.warn("Error playing audio", err);
    }
  };

  const loadData = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const [groupRes, postsRes] = await Promise.all([
        fetchGroupDetail(id),
        fetchGroupPosts(id).catch(() => ({ posts: [] })),
      ]);
      setGroup(groupRes.group);
      setPosts(postsRes.posts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load group details");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  const loadMessages = useCallback(async () => {
    if (!id || activeTab !== "chat") return;
    try {
      const res = await fetchGroupMessages(id);
      setMessages(res.messages);
    } catch (e) {
      console.error("Failed to load messages", e);
    }
  }, [id, activeTab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === "chat") {
      setIsLoadingMessages(true);
      loadMessages().finally(() => setIsLoadingMessages(false));

      const interval = setInterval(loadMessages, 5000); // Poll every 5s
      return () => clearInterval(interval);
    }
  }, [activeTab, loadMessages]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleJoinLeave = async () => {
    if (!group) return;
    setJoinLoading(true);
    try {
      if (group.isMember) {
        await leaveCommunityGroup(group.id);
        Alert.alert("Left group", `You are no longer in ${group.name}.`);
      } else {
        await joinCommunityGroup(group.id);
        Alert.alert("Success!", `You have joined ${group.name}.`);
      }
      // Reload group data to update membership status and count
      const res = await fetchGroupDetail(group.id);
      setGroup(res.group);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Action failed");
    } finally {
      setJoinLoading(false);
    }
  };

  const handlePost = async () => {
    if (!id || !newPostContent.trim()) return;
    setIsPosting(true);
    try {
      const uploadedMedia = [];
      if (selectedMedia.length > 0) {
        setIsUploadingMedia(true);
        for (const item of selectedMedia) {
          const res = await uploadCrimeMediaFile({
            uri: item.uri,
            name: item.name,
            mimeType: item.mimeType,
            folder: "community" });
          uploadedMedia.push({
            mediaType: item.type,
            fileUrl: res.url,
            fileName: item.name,
            fileSizeBytes: res.fileSizeBytes,
            mimeType: item.mimeType });
        }
        setIsUploadingMedia(false);
      }

      await createGroupPost(id, {
        content: newPostContent.trim(),
        media: uploadedMedia });

      setNewPostContent("");
      setSelectedMedia([]);
      // Reload posts
      const res = await fetchGroupPosts(id);
      setPosts(res.posts);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not create post");
    } finally {
      setIsPosting(false);
      setIsUploadingMedia(false);
    }
  };

  const handleInvite = async () => {
    if (!id || !inviteEmail.trim()) return;
    setIsInviting(true);
    try {
      await inviteToGroup(id, inviteEmail.trim());
      Alert.alert("Success", "Invitation sent successfully!");
      setInviteModalVisible(false);
      setInviteEmail("");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not send invitation");
    } finally {
      setIsInviting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!id || !newMessage.trim()) return;
    setIsSending(true);
    try {
      await sendGroupMessage(id, newMessage.trim());
      setNewMessage("");
      loadMessages();
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8 });
    if (!result.canceled) {
      const asset = result.assets[0];
      setSelectedMedia((prev) => [
        ...prev,
        {
          uri: asset.uri,
          name: asset.uri.split("/").pop() || "image.jpg",
          mimeType: asset.type === "image" ? "image/jpeg" : "application/octet-stream",
          type: "PHOTO" },
      ]);
      setMediaMenuVisible(false);
    }
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true });
    if (!result.canceled) {
      const asset = result.assets[0];
      setSelectedMedia((prev) => [
        ...prev,
        {
          uri: asset.uri,
          name: asset.uri.split("/").pop() || "video.mp4",
          mimeType: "video/mp4",
          type: "VIDEO" },
      ]);
      setMediaMenuVisible(false);
    }
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true });
    if (!result.canceled) {
      const asset = result.assets[0];
      setSelectedMedia((prev) => [
        ...prev,
        {
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType || "application/octet-stream",
          type: "DOCUMENT" },
      ]);
      setMediaMenuVisible(false);
    }
  };

  const pickAudio = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "audio/*",
      copyToCacheDirectory: true });
    if (!result.canceled) {
      const asset = result.assets[0];
      setSelectedMedia((prev) => [
        ...prev,
        {
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType || "audio/mpeg",
          type: "AUDIO" },
      ]);
      setMediaMenuVisible(false);
    }
  };

  const removeMedia = (index: number) => {
    setSelectedMedia((prev) => prev.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <CitizenShell>
        <LoadingState fullScreen message="Loading group…" />
      </CitizenShell>
    );
  }

  if (error || !group) {
    return (
      <CitizenShell>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || "Group not found"}</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </CitizenShell>
    );
  }

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <View style={{ paddingHorizontal: 20 }}>
        <ScreenTitle
          title={group.name}
          subtitle={`${group.memberCount} ${group.memberCount === 1 ? "member" : "members"}${group.isMember ? ", and you" : ""}`}
          back="/(citizen)/communities"
        />
      </View>

      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === "feed" && styles.segmentBtnActive]}
          onPress={() => setActiveTab("feed")}
        >
          <Text style={[styles.segmentText, activeTab === "feed" && styles.segmentTextActive]}>Feed</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === "chat" && styles.segmentBtnActive]}
          onPress={() => setActiveTab("chat")}
          disabled={!group.isMember}
        >
          <Text style={[styles.segmentText, activeTab === "chat" && styles.segmentTextActive]}>Chat</Text>
          {!group.isMember && <Icon name="lock-closed" size={12} color={ui.textTertiary} style={{ marginLeft: 4 }} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === "info" && styles.segmentBtnActive]}
          onPress={() => setActiveTab("info")}
        >
          <Text style={[styles.segmentText, activeTab === "info" && styles.segmentTextActive]}>About</Text>
        </TouchableOpacity>
      </View>

      {activeTab === "feed" && (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          contentContainerStyle={styles.listContainer}
          ListHeaderComponent={
            <>
              {group.isMember ? (
                <View style={styles.postInputCard}>
                  <TextInput
                    style={styles.input}
                    placeholder="Tell your neighbours something"
                    multiline
                    value={newPostContent}
                    onChangeText={setNewPostContent}
                  />

                  {selectedMedia.length > 0 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaPreviewList}>
                      {selectedMedia.map((item, index) => (
                        <View key={index} style={styles.mediaPreviewItem}>
                          {item.type === "PHOTO" ? (
                            <Image source={{ uri: item.uri }} style={styles.mediaPreviewThumb} />
                          ) : (
                            <View style={[styles.mediaPreviewThumb, styles.mediaPreviewIcon]}>
                              <Icon
                                name={item.type === "VIDEO" ? "videocam" : item.type === "AUDIO" ? "mic" : "document"}
                                size={24}
                                color={ui.textSecondary}
                              />
                            </View>
                          )}
                          <TouchableOpacity style={styles.removeMediaBtn} onPress={() => removeMedia(index)}>
                            <Icon name="close-circle" size={20} color={ui.danger} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </ScrollView>
                  )}

                  <View style={styles.postInputActions}>
                    <TouchableOpacity style={styles.addMediaBtn} onPress={() => setMediaMenuVisible(true)}>
                      <Icon name="add-circle-outline" size={28} color={ui.accent} />
                      <Text style={styles.addMediaBtnText}>Add a file</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.postBtn, (!newPostContent.trim() && selectedMedia.length === 0) && styles.postBtnDisabled]}
                      onPress={handlePost}
                      disabled={isPosting || isUploadingMedia || (!newPostContent.trim() && selectedMedia.length === 0)}
                    >
                      {isPosting || isUploadingMedia ? (
                        <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
                      ) : (
                        <Text style={styles.postBtnText}>Post</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.lockedCard}>
                  
                  <Text style={styles.lockedTitle}>Members only</Text>
                  <Text style={styles.lockedText}>Join to read posts and chat.</Text>
                  <TouchableOpacity style={styles.joinSmallBtn} onPress={handleJoinLeave}>
                    <Text style={styles.joinSmallBtnText}>Join this group</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          }
          renderItem={({ item }) => (
            <View style={styles.postCard}>
              <View style={styles.postHeader}>
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{item.author.displayName[0]}</Text>
                </View>
                <View>
                  <Text style={styles.authorName}>{item.author.displayName}</Text>
                  <Text style={styles.postTime}>{dateTime(item.createdAt)}</Text>
                </View>
                {item.isPinned && (
                  <View style={styles.pinnedBadge}>
                    <Text style={styles.pinnedText}>Pinned</Text>
                  </View>
                )}
              </View>
              <Text style={styles.postContent}>{item.content}</Text>

              {item.media && item.media.length > 0 && (
                <PostMediaGallery
                  media={item.media}
                  activeMediaId={activeMediaId}
                  onPlayAudio={handlePlayAudio}
                />
              )}
            </View>
          )}
          ListEmptyComponent={
            group.isMember ? (
              <View style={styles.emptyFeed}>
                
                <Text style={styles.emptyText}>No posts yet. Yours can be the first.</Text>
              </View>
            ) : null
          }
        />
      )}

      {activeTab === "chat" && (
        <View style={styles.chatContainer}>
          {isLoadingMessages ? (
            <View style={styles.chatListContent}>
              {[1, 2, 3, 4, 5].map((i) => (
                <View key={i} style={styles.messageRow}>
                  <Skeleton width={32} height={32} circle style={{ marginRight: 8 }} />
                  <View style={[styles.msgBubble, { width: "70%" }]}>
                    <Skeleton width="40%" height={12} style={{ marginBottom: 8 }} />
                    <Skeleton width="100%" height={14} style={{ marginBottom: 6 }} />
                    <Skeleton width="80%" height={14} />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <FlatList
              data={messages}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.chatListContent}
              renderItem={({ item }) => (
                <View style={styles.messageRow}>
                  <View style={styles.msgAvatar}>
                    <Text style={styles.msgAvatarText}>{item.sender.name[0]}</Text>
                  </View>
                  <View style={styles.msgBubble}>
                    <Text style={styles.msgSenderName}>{item.sender.name}</Text>
                    <Text style={styles.msgText}>{item.content}</Text>
                    <Text style={styles.msgTime}>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>
                </View>
              )}
              inverted={false}
              ListEmptyComponent={
                <View style={styles.chatEmpty}>
                  <Text style={styles.chatEmptyText}>No messages yet. Start a conversation!</Text>
                </View>
              }
            />
          )}
          <View style={styles.chatInputContainer}>
            <TextInput
              style={styles.chatInput}
              placeholder="Type a message..."
              value={newMessage}
              onChangeText={setNewMessage}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendBtn, !newMessage.trim() && styles.sendBtnDisabled]}
              onPress={handleSendMessage}
              disabled={isSending || !newMessage.trim()}
            >
              {isSending ? (
                <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
              ) : (
                <Icon name="send" size={20} color={ui.onFill} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {activeTab === "info" && (
        <ScrollView contentContainerStyle={styles.infoContainer}>
          <View style={styles.infoSection}>
            
            <View style={styles.infoCard}>
              <Text style={styles.descriptionText}>
                {group.description || "This group has no description."}
              </Text>
            </View>
          </View>

          <View>
            <Fact label="Members" value={String(group.memberCount)} />
            <Fact label="Covers" value={`${group.radiusKm} km around the group`} />
            <Fact label="Started" value={shortDate(group.createdAt)} />
          </View>


          <View style={styles.infoSection}>
            
            <View style={styles.actionList}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setInviteModalVisible(true)}>
                <Icon name="person-add" size={20} color={ui.accent} />
                <Text style={styles.actionBtnText}>Invite someone</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, group.isMember ? styles.actionBtnDanger : styles.actionBtnSuccess]}
                onPress={handleJoinLeave}
                disabled={joinLoading}
              >
                {joinLoading ? (
                  <CrimeBookLoader size="small" ballColor={ui.accent} />
                ) : (
                  <>
                    <Icon
                      name={group.isMember ? "log-out" : "enter"}
                      size={20}
                      color={group.isMember ? ui.danger : ui.success}
                    />
                    <Text style={[styles.actionBtnText, { color: group.isMember ? ui.danger : ui.success }]}>
                      {group.isMember ? "Leave group" : "Join group"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      )}

      {/* Media Pick Menu */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={mediaMenuVisible}
        onRequestClose={() => setMediaMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMediaMenuVisible(false)}
        >
          <View style={styles.mediaMenuContent}>
            <Text style={styles.mediaMenuTitle}>Add a file</Text>
            <View style={styles.mediaOptionsGrid}>
              <TouchableOpacity style={styles.mediaOption} onPress={pickImage}>
                <View style={[styles.mediaOptionIcon, { backgroundColor: ui.fill }]}><Icon name="image" size={28} color={ui.onFill} />
                </View>
                <Text style={styles.mediaOptionLabel}>Image</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.mediaOption} onPress={pickVideo}>
                <View style={[styles.mediaOptionIcon, { backgroundColor: ui.fill }]}><Icon name="videocam" size={28} color={ui.onFill} />
                </View>
                <Text style={styles.mediaOptionLabel}>Video</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.mediaOption} onPress={pickAudio}>
                <View style={[styles.mediaOptionIcon, { backgroundColor: ui.fill }]}><Icon name="mic" size={28} color={ui.onFill} />
                </View>
                <Text style={styles.mediaOptionLabel}>Audio</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.mediaOption} onPress={pickDocument}>
                <View style={[styles.mediaOptionIcon, { backgroundColor: ui.fill }]}><Icon name="document" size={28} color={ui.onFill} />
                </View>
                <Text style={styles.mediaOptionLabel}>Docs</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={inviteModalVisible}
        onRequestClose={() => setInviteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Invite someone</Text>
            <Text style={styles.modalSubtitle}>Enter an email to invite someone to {group.name}.</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={inviteEmail}
              onChangeText={setInviteEmail}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setInviteModalVisible(false);
                  setInviteEmail("");
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalInviteBtn, !inviteEmail.trim() && styles.modalInviteBtnDisabled]}
                onPress={handleInvite}
                disabled={isInviting || !inviteEmail.trim()}
              >
                {isInviting ? (
                  <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
                ) : (
                  <Text style={styles.modalInviteText}>Send invite</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  segmentContainer: { flexDirection: "row", paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: ui.border },
  segmentBtn: { minHeight: 52, marginRight: 28, borderBottomWidth: 4, borderBottomColor: "transparent", flexDirection: "row", alignItems: "center" },
  segmentBtnActive: { borderBottomColor: ui.line },
  segmentText: { fontSize: 18, fontWeight: "600", color: ui.textSecondary },
  segmentTextActive: { color: ui.text, fontWeight: "700" },
  listContainer: { padding: 20, paddingBottom: 40 },
  descriptionText: { fontSize: 18, color: ui.text, lineHeight: 28 },
  postInputCard: { backgroundColor: ui.surfaceFaint, marginHorizontal: -20, marginTop: -20, padding: 20, marginBottom: 4 },
  input: { fontSize: 17, lineHeight: 25, color: ui.text, minHeight: 64, textAlignVertical: "top" },
  postBtn: { backgroundColor: ui.fill, minHeight: 48, justifyContent: "center", paddingHorizontal: 24 },
  postBtnDisabled: { backgroundColor: ui.fillDisabled },
  postBtnText: { color: ui.onFill, fontWeight: "700", fontSize: 17 },
  lockedCard: { paddingVertical: 12 },
  lockedTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  lockedText: { fontSize: 17, lineHeight: 25, color: ui.textSecondary, marginTop: 6, marginBottom: 20 },
  joinSmallBtn: { backgroundColor: ui.fill, paddingHorizontal: 20, minHeight: 60, justifyContent: "center" },
  joinSmallBtnText: { color: ui.onFill, fontWeight: "700", fontSize: 18 },
  postCard: { paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: ui.border },
  postHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  avatarPlaceholder: { width: 44, height: 44, backgroundColor: ui.fillAlt, justifyContent: "center", alignItems: "center", marginRight: 12 },
  avatarInitial: { color: ui.onFill, fontWeight: "700", fontSize: 20 },
  authorName: { fontSize: 17, fontWeight: "700", color: ui.text },
  postTime: { fontSize: 15, color: ui.textSecondary },
  pinnedBadge: { marginLeft: "auto" },
  pinnedText: { fontSize: 15, color: ui.accent, fontWeight: "700" },
  postContent: { fontSize: 17, color: ui.text, lineHeight: 26 },
  emptyFeed: { paddingVertical: 24 },
  emptyText: { fontSize: 17, color: ui.textSecondary, lineHeight: 25 },

  // Chat Styles
  chatContainer: { flex: 1 },
  chatListContent: {
    padding: 16,
    paddingBottom: 24 },
  messageRow: {
    flexDirection: "row",
    marginBottom: 16,
    maxWidth: "85%" },
  msgAvatar: { width: 36, height: 36, backgroundColor: ui.fillAlt, justifyContent: "center", alignItems: "center", marginRight: 10 },
  msgAvatarText: { fontSize: 16, fontWeight: "700", color: ui.onFill },
  msgBubble: { backgroundColor: ui.surfaceFaint, padding: 14, flexShrink: 1 },
  msgSenderName: { fontSize: 15, fontWeight: "700", color: ui.text, marginBottom: 2 },
  msgText: { fontSize: 17, color: ui.text, lineHeight: 25 },
  msgTime: { fontSize: 14, color: ui.textSecondary, marginTop: 4 },
  chatEmpty: { paddingVertical: 24 },
  chatEmptyText: { fontSize: 17, color: ui.textSecondary },
  chatInputContainer: { flexDirection: "row", padding: 12, borderTopWidth: 1, borderTopColor: ui.border, alignItems: "flex-end", gap: 4 },
  chatInput: { flex: 1, minHeight: 52, maxHeight: 120, backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, color: ui.text },
  sendBtn: { width: 52, height: 52, backgroundColor: ui.fill, alignItems: "center", justifyContent: "center" },
  sendBtnDisabled: { backgroundColor: ui.fillDisabled },

  // Info Styles
  infoContainer: {
    padding: 20,
    gap: 24 },
  infoSection: {},
  infoCard: {},
  actionList: {},
  actionBtn: { flexDirection: "row", alignItems: "center", minHeight: 60, borderTopWidth: 1, borderTopColor: ui.border, gap: 14 },
  actionBtnDanger: {},
  actionBtnSuccess: {},
  actionBtnText: { fontSize: 18, fontWeight: "700", color: ui.text },

  errorText: { color: ui.danger, fontSize: 16, marginBottom: 20 },
  backBtn: { backgroundColor: ui.surfaceFaint, paddingHorizontal: 20, paddingVertical: 10, },
  backBtnText: { color: ui.textSecondary, fontWeight: "600" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(4,24,47,0.6)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: ui.bg, padding: 24, paddingBottom: 36 },
  modalTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  modalSubtitle: { fontSize: 16, color: ui.textSecondary, marginBottom: 20, lineHeight: 23 },
  modalInput: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, minHeight: 52, fontSize: 17, color: ui.text, marginBottom: 16 },
  modalButtons: { flexDirection: "row", gap: 4 },
  modalCancelBtn: { backgroundColor: ui.surfaceFaint, flex: 1, minHeight: 60, paddingHorizontal: 18, justifyContent: "center" },
  modalCancelText: { color: ui.text, fontWeight: "700", fontSize: 18 },
  modalInviteBtn: { backgroundColor: ui.fill, flex: 2, minHeight: 60, paddingHorizontal: 18, justifyContent: "center" },
  modalInviteBtnDisabled: { backgroundColor: ui.fillDisabled },
  modalInviteText: { color: ui.onFill, fontWeight: "700", fontSize: 18 },

  // Multimedia & Settings Styles
  postInputActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center" },
  addMediaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6 },
  addMediaBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: ui.accent },
  mediaPreviewList: {
    marginBottom: 12 },
  mediaPreviewItem: {
    marginRight: 10,
    position: "relative" },
  mediaPreviewThumb: {
    width: 60,
    height: 60,
    backgroundColor: ui.surfaceFaint },
  mediaPreviewIcon: {
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: ui.border },
  removeMediaBtn: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: ui.bg, },
  // Enhanced Media Gallery Styles
  postMediaGallery: {
    marginTop: 12,
    gap: 12 },
  imageGrid1: {
    overflow: "hidden",
    backgroundColor: ui.surfaceFaint },
  gridImageFull: {
    width: "100%",
    aspectRatio: 16 / 9 },
  imageGrid2: {
    flexDirection: "row",
    gap: 4,
    height: 200,
    overflow: "hidden" },
  gridImageHalf: {
    flex: 1,
    height: "100%" },
  imageGrid3: {
    flexDirection: "row",
    gap: 4,
    height: 240,
    overflow: "hidden" },
  gridImageMain: {
    flex: 2,
    height: "100%" },
  gridImageSideCol: {
    flex: 1,
    gap: 4 },
  gridImageSide: {
    flex: 1,
    width: "100%" },
  gridImageMoreContainer: {
    flex: 1,
    position: "relative" },
  gridMoreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center" },
  gridMoreText: {
    color: ui.onFill,
    fontSize: 20,
    fontFamily: HEADING_FONT },
  videoPlayerContainer: {
    overflow: "hidden",
    backgroundColor: ui.fill,
    aspectRatio: 16 / 9 },
  videoPlayer: {
    width: "100%",
    height: "100%" },
  audioCard: { flexDirection: "row", alignItems: "center", backgroundColor: ui.surfaceFaint, padding: 12, gap: 12 },
  audioIconContainer: { width: 44, height: 44, backgroundColor: ui.fill, justifyContent: "center", alignItems: "center" },
  audioInfo: {
    flex: 1 },
  audioName: {
    fontSize: 16,
    fontWeight: "600",
    color: ui.text },
  audioSubtext: {
    fontSize: 14,
    color: ui.textSecondary,
    marginTop: 2 },

  mediaAttachmentItem: { flexDirection: "row", alignItems: "center", backgroundColor: ui.surfaceFaint, padding: 14, gap: 12 },
  mediaAttachmentName: {
    fontSize: 15,
    color: ui.text,
    flex: 1 },
  mediaMenuContent: { backgroundColor: ui.bg, padding: 24, paddingBottom: 36 },
  mediaMenuTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text, marginBottom: 16 },
  mediaOptionsGrid: { flexDirection: "row", gap: 8 },
  mediaOption: { flex: 1, gap: 8 },
  mediaOptionIcon: { height: 72, justifyContent: "center", alignItems: "center" },
  mediaOptionLabel: { fontSize: 16, fontWeight: "700", color: ui.text } }));
