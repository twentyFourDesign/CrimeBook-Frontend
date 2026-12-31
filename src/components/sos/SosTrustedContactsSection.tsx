"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../common/Text";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { LoadingState } from "../../../src/components/common/LoadingState";
import { Icon } from "../common/Icon";
import {
  addSosTrustedContact,
  fetchSosTrustedContacts,
  removeSosTrustedContact,
  type SosTrustedContactItem } from "../../auth/api";
import { HEADING_FONT } from "../../theme/fonts";
import { themed } from "../../theme/themed";
import { useTheme } from "../../theme/ThemeContext";

export function SosTrustedContactsSection() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const [contacts, setContacts] = useState<SosTrustedContactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadContacts = useCallback(async () => {
    try {
      const res = await fetchSosTrustedContacts();
      setContacts(res.contacts);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not load contacts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const handleAdd = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      Alert.alert("Email required", "Enter an email for a family member or friend.");
      return;
    }

    setAdding(true);
    try {
      const res = await addSosTrustedContact(trimmedEmail, name.trim() || undefined);
      setContacts((prev) => {
        const without = prev.filter((c) => c.email.toLowerCase() !== trimmedEmail);
        return [...without, res.contact];
      });
      setEmail("");
      setName("");
    } catch (e) {
      Alert.alert("Could not add contact", e instanceof Error ? e.message : "Try again");
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = (contact: SosTrustedContactItem) => {
    Alert.alert(
      "Remove contact",
      `Stop alerting ${contact.name} (${contact.email}) on SOS?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setRemovingId(contact.id);
            try {
              await removeSosTrustedContact(contact.id);
              setContacts((prev) => prev.filter((c) => c.id !== contact.id));
            } catch (e) {
              Alert.alert("Error", e instanceof Error ? e.message : "Could not remove contact");
            } finally {
              setRemovingId(null);
            }
          } },
      ]
    );
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>People we tell</Text>
      <Text style={styles.body}>
        When you start an SOS, we email these people a link that shows where you are. They do not need the app. If they have it, they also get a notification.
      </Text>

      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Name"
        placeholderTextColor={ui.textTertiary}
        autoCapitalize="words"
        editable={!adding}
      />

      <View style={styles.inputRow}>
        <TextInput
          style={[styles.input, styles.inputFlex]}
          value={email}
          onChangeText={setEmail}
          placeholder="name@example.com"
          placeholderTextColor={ui.textTertiary}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          editable={!adding}
        />
        <TouchableOpacity
          style={[styles.addBtn, adding && styles.addBtnDisabled]}
          onPress={handleAdd}
          disabled={adding}
        >
          {adding ? (
            <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
          ) : (
            <Text style={styles.addBtnText}>Add</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <LoadingState size="small" message="Loading contacts…" />
      ) : contacts.length === 0 ? (
        <Text style={styles.empty}>You have not added anyone yet.</Text>
      ) : (
        <View style={styles.list}>
          {contacts.map((contact) => (
            <View key={contact.id} style={styles.contactRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{contact.name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={styles.contactInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  {null}
                </View>
                <Text style={styles.contactEmail}>{contact.email}{contact.onApp ? ", uses CrimeBook" : ""}</Text>
              </View>
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => handleRemove(contact)}
                disabled={removingId === contact.id}
              >
                {removingId === contact.id ? (
                  <CrimeBookLoader size="small" ballColor={ui.accent} />
                ) : (
                  <Icon name="trash-outline" size={24} color={ui.danger} />
                )}
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = themed((ui) => ({
  card: { gap: 12, marginTop: 28 },
  title: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  body: { fontSize: 17, color: ui.textSecondary, lineHeight: 25 },
  inputRow: { flexDirection: "row", gap: 4 },
  input: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, minHeight: 52, fontSize: 17, color: ui.text },
  inputFlex: { flex: 1, minWidth: 0 },
  addBtn: { backgroundColor: ui.fill, paddingHorizontal: 20, justifyContent: "center", alignItems: "center", minWidth: 76 },
  addBtnDisabled: { opacity: 0.7 },
  addBtnText: { color: ui.onFill, fontWeight: "700", fontSize: 18 },
  empty: { fontSize: 17, color: ui.textSecondary },
  list: { marginTop: 4 },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 14, borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 14 },
  avatar: { width: 48, height: 48, backgroundColor: ui.fillAlt, alignItems: "center", justifyContent: "center" },
  avatarText: { color: ui.onFill, fontWeight: "700", fontSize: 22 },
  contactInfo: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  contactName: { fontSize: 18, fontWeight: "700", color: ui.text },
  contactEmail: { fontSize: 16, lineHeight: 23, color: ui.textSecondary },
  removeBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" } }));
